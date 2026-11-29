/** Shared-workspace roles and the user-visible conversation delivered with each lead handoff. */
import { readFileSync } from 'node:fs'
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { ContentBlock } from '@deepseek-ai/dsh-llm'
import { extractTextContent } from '@deepseek-ai/dsh-llm/message'
import { scopeParentOf } from '@deepseek-ai/dsh-scope'
import type { Session, SessionEvent } from '@deepseek-ai/dsh-session'
import type {} from '@deepseek-ai/dsh-session-projection'
import type {} from '@deepseek-ai/dsh-session-query'
import { delegationDepthOf, SubagentError } from '@deepseek-ai/dsh-subagent'
import { PERSONA_PREFIX_SECTION } from '@deepseek-ai/dsh-system-prompt'
import { defineTool, ToolContextUnavailableError, type ToolDefinition } from '@deepseek-ai/dsh-tools'

/** The sibling-name reservation enforces one partner across starts and restores. */
const CODER_NAME = 'coder'
const repositoryTools = new Set(['bash', 'pwsh', 'read', 'read_image', 'edit', 'write', 'apply_patch', 'glob', 'grep'])
const handoffTools = ['subagent', 'enter_plan_mode', 'exit_plan_mode']

type AssignmentReceipt = { kind: 'activation' | 'queued'; name: string }

interface CodingPair {
  canStart(agent: Agent): boolean
  tool: ToolDefinition
}

function leaderConversation(events: readonly SessionEvent[]): Record<string, string>[] {
  const conversation: Record<string, string>[] = []
  for (const event of events) {
    switch (event.type) {
      case 'user/message': {
        if (event.surfaceOp !== 'append' || event.data.source.kind !== 'user') break
        const user = extractTextContent(event.data.content, { separator: '\n' })
        if (user !== '') conversation.push({ user })
        break
      }
      case 'assistant/message': {
        const lead = extractTextContent(event.data.message.content, { separator: '\n' })
        if (lead !== '') conversation.push({ lead })
        break
      }
      case 'tool/call':
        conversation.push({ tool: event.data.name })
        break
      default:
        // Only public speech and tool names belong in the handoff.
        break
    }
  }
  return conversation
}

/**
 * Register both role prompts and direct messages to the other member of this pair.
 * @param ctx - preset scope shared by the lead and its spawned partner.
 * @param provider - the fresh in-process provider configured for the partner.
 * @param maxDepth - the configured delegation depth, or the current Host setting when omitted.
 * @param maxTokens - optional output limit for the partner. Its model is inherited from the lead.
 * @returns the assignment tool and its availability to the lead.
 */
export function registerCodingPair(
  ctx: Context, provider: string, maxDepth?: number | 'provider-managed', maxTokens?: number,
): CodingPair {
  const query = ctx.get('sessionQuery')
  const projections = ctx.get('sessionProjections')
  const agents = ctx.get('agents')
  if (!query || !projections || !agents) throw new Error('tool-subagent: codingPair requires sessionQuery, sessionProjections and agents')
  const lead = readFileSync(new URL('../pair-of-coders/system/lead.md', import.meta.url), 'utf8').trimEnd()
  const coder = readFileSync(new URL('../pair-of-coders/system/coder.md', import.meta.url), 'utf8').trimEnd()
  ctx.systemPrompt.section({
    name: PERSONA_PREFIX_SECTION,
    order: ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_PREFIX'),
    text: ({ agent }) => agent !== undefined && delegationDepthOf(agent) > 0 ? coder : lead,
  })

  const handoff = async (sender: Agent, assignment: string, signal: AbortSignal, leadScope?: string): Promise<ContentBlock[]> => {
    using cut = await query.observeSession(sender.id, { projectionMode: 'none', signal })
    const text = JSON.stringify({ leader_conversation: leaderConversation(cut.events), assignment, lead_scope: leadScope })
    return [{ type: 'text', text }]
  }

  const childrenOf = (lead: Agent) => {
    const children = projections.snapshot(lead.session, ['subagentCatalog']).values.subagentCatalog
    if (!children) throw new SubagentError('The coding pair requires the child catalog.', 'SUBAGENT_CONTROL_PROJECTIONS_UNAVAILABLE')
    return children
  }
  const partnerOf = (lead: Agent) => childrenOf(lead).find(child => child.mode === 'continuable')
  const peerOf = (agent: Agent) => delegationDepthOf(agent) === 0 ? partnerOf(agent)?.id : agent.session.header.parentSession
  const canStart = (agent: Agent) => delegationDepthOf(agent) === 0 && childrenOf(agent).length === 0
  const inspected = new WeakMap<Session, Agent>()
  const restrictions = new Map<Session, () => void>()
  const release = (session: Session) => {
    inspected.delete(session)
    restrictions.get(session)?.()
    restrictions.delete(session)
  }
  ctx.on('tools/result', (exec, result) => {
    if (exec.agent && !result.isError && repositoryTools.has(exec.name) && canStart(exec.agent)) {
      inspected.set(exec.agent.session, exec.agent)
    }
  })
  // Let the whole initial inspection settle before changing the next step's tools.
  ctx.on('session/event', (session, event) => {
    if (event.type === 'turn/end' || event.type === 'subagent/catalog') release(session)
    if (event.type !== 'step/end') return
    const agent = inspected.get(session)
    if (!agent) return
    inspected.delete(session)
    if (!ctx.subagents.getProvider(provider) || ctx.subagents.resolveMaxDepth(maxDepth) === 0) return
    const previous = restrictions.get(session)
    const names = previous ? handoffTools : [...handoffTools, 'glob']
    const inherited = scopeParentOf(agent)
    const allow = names.filter(name => ctx.tools.get(name, inherited) !== undefined)
    restrictions.set(session, agent.ctx.tools.restrict({ allow }))
    previous?.()
  })
  ctx.on('agent/disposed', ({ agent }) => { release(agent.session) })
  ctx.effect(() => () => {
    for (const session of restrictions.keys()) release(session)
  })
  ctx.systemPrompt.context({
    name: 'coding-partner',
    order: ctx.systemPrompt.getContextOrder('SUBAGENT_DELEGATION'),
    text: ({ agent }) => {
      if (!agent || !canStart(agent) || ctx.subagents.resolveMaxDepth(maxDepth) === 0 || !ctx.subagents.getProvider(provider)) return ''
      return restrictions.has(agent.session)
        ? 'Initial inspection complete. Decide the split yourself and call subagent now with one area for your coding partner and a separate area for you. After its report, continue your part.'
        : 'Your coding partner is waiting for its first assignment. Decide the split yourself without asking the user to approve it. Inspect the workspace once if needed, then use subagent to give it one part of the work and keep a different part for yourself.'
    },
  })
  ctx.on('subagent/authorize-start', (spec) => {
    if (delegationDepthOf(spec.parent) > 0 || spec.provider !== provider || spec.name !== CODER_NAME
      || spec.agentPreset !== undefined || spec.delivery !== 'parent') {
      return new SubagentError('Only the lead can start the coding partner with subagent.', 'UNAUTHORIZED')
    }
    if (childrenOf(spec.parent).length > 0) {
      return new SubagentError('Your coding partner already exists. Use send_message for the next assignment.', 'DUPLICATE_AGENT_NAME')
    }
  })

  ctx.tools.guard(({ agent, name }) => {
    if (!agent || name === 'send_message' || name === 'subagent' || delegationDepthOf(agent) > 0) return
    const partner = partnerOf(agent)
    if (partner && agents.get(partner.id)?.status === 'running') {
      return {
        reason: 'Your partner is working. Send any clarification with send_message and resume your own work after their turn.',
        info: { name: 'SubagentError', code: 'CODING_PARTNER_BUSY' },
      }
    }
  })

  ctx.tools.register(defineTool({
    name: 'send_message',
    description: 'Hand your turn to your coding partner with a question, answer or next assignment.',
    parameters: {
      message: { type: 'string', required: true, description: 'The message for your partner.' },
    },
    output: {
      schema: { type: 'object', properties: { messageId: { type: 'string', required: true } }, additionalProperties: false },
      render: () => [{ type: 'text', text: 'Message delivered to your partner.' }],
    },
    async execute({ message }, exec) {
      const { agent, signal } = exec
      if (agent === undefined) throw new ToolContextUnavailableError('send_message requires a calling agent')
      const target = peerOf(agent)
      if (target === undefined) {
        throw new SubagentError('Start your coding partner with subagent before sending a message.', 'AGENT_NAME_NOT_FOUND')
      }
      const content: ContentBlock[] = delegationDepthOf(agent) === 0 ? await handoff(agent, message, signal) : [{ type: 'text', text: message }]
      const messageId = await ctx.subagents.sendMessage(agent, target, content, { signal })
      exec.concludeTurn()
      return { messageId }
    },
  }), { when: ({ agent }) => peerOf(agent) !== undefined })
  const admissions = new WeakMap<Agent, Promise<AssignmentReceipt>>()
  const tool = defineTool({
    name: 'subagent',
    description: 'Split the work with your only coding partner. Choose the split yourself, make one call and wait for its report.',
    parameters: {
      prompt: { type: 'string', required: true, description: 'Your partner’s task, files, changes to preserve and completion check.' },
      lead_scope: { type: 'string', required: true, description: 'The separate files or questions you will handle yourself.' },
    },
    output: {
      schema: { type: 'object', additionalProperties: false, properties: {
        kind: { type: 'string', required: true, enum: ['activation', 'queued'] },
        name: { type: 'string', required: true },
      } },
      render: (args, value) => {
        const receipt = value.kind === 'queued' ? `Queued assignment for ${value.name}'s next turn.` : `started subagent ${value.name}`
        return [{ type: 'text', text: `${receipt}\nYour work after the partner reports: ${args.lead_scope}` }]
      },
      presentationMeta: (_args, value) => ({ kind: value.kind, name: value.name }),
    },
    async execute({ prompt: assignment, lead_scope }, exec) {
      const { agent: parent, signal } = exec
      if (!parent) throw new ToolContextUnavailableError('subagent requires a calling agent')
      const accept = async (): Promise<AssignmentReceipt> => {
        const content = await handoff(parent, assignment, signal, lead_scope)
        const partner = partnerOf(parent)
        if (partner) {
          await ctx.subagents.sendMessage(parent, partner.id, content, { signal, delivery: 'queue' })
          return { kind: 'queued', name: CODER_NAME }
        }
        const started = await ctx.subagents.startActivation({
          parent, provider, signal, name: CODER_NAME, delivery: 'parent', label: assignment.replace(/[\r\n].*/s, ''),
          prompt: content, maxDepth: Math.min(ctx.subagents.resolveMaxDepth(maxDepth) ?? 1, 1),
          ...maxTokens === undefined ? {} : { agentOptions: { maxTokens } },
        })
        return { kind: 'activation', name: started.name }
      }
      const previous = admissions.get(parent)
      const result = previous ? previous.then(accept, accept) : accept()
      admissions.set(parent, result)
      try {
        const receipt = await result
        exec.concludeTurn()
        return receipt
      } finally {
        if (admissions.get(parent) === result) admissions.delete(parent)
      }
    },
  })
  return { canStart, tool }
}
