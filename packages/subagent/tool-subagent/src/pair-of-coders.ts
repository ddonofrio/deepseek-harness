/** Shared-workspace roles and the user-visible conversation delivered with each lead handoff. */
import { readFileSync } from 'node:fs'
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { ContentBlock } from '@deepseek-ai/dsh-llm'
import { extractTextContent } from '@deepseek-ai/dsh-llm/message'
import type { SessionEvent } from '@deepseek-ai/dsh-session'
import type {} from '@deepseek-ai/dsh-session-projection'
import type {} from '@deepseek-ai/dsh-session-query'
import { delegationDepthOf, SubagentError } from '@deepseek-ai/dsh-subagent'
import { PERSONA_PREFIX_SECTION } from '@deepseek-ai/dsh-system-prompt'
import { defineTool, ToolContextUnavailableError } from '@deepseek-ai/dsh-tools'

/** The sibling-name reservation enforces one partner across starts and restores. */
export const CODER_NAME = 'coder'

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
 * @returns the handoff builder for the initial delegation and subsequent lead messages.
 */
export function registerCodingPair(
  ctx: Context, provider: string,
): (sender: Agent, assignment: string, signal: AbortSignal) => Promise<ContentBlock[]> {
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

  const handoff = async (sender: Agent, assignment: string, signal: AbortSignal): Promise<ContentBlock[]> => {
    using cut = await query.observeSession(sender.id, { projectionMode: 'none', signal })
    const text = JSON.stringify({ leader_conversation: leaderConversation(cut.events), assignment })
    return [{ type: 'text', text }]
  }

  const childrenOf = (lead: Agent) => {
    const children = projections.snapshot(lead.session, ['subagentCatalog']).values.subagentCatalog
    if (!children) throw new SubagentError('The coding pair requires the child catalog.', 'SUBAGENT_CONTROL_PROJECTIONS_UNAVAILABLE')
    return children
  }
  const partnerOf = (lead: Agent) => childrenOf(lead).find(child => child.mode === 'continuable')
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
      const isLead = delegationDepthOf(agent) === 0
      const target = isLead ? partnerOf(agent)?.id : agent.session.header.parentSession
      if (target === undefined) {
        throw new SubagentError('Start your coding partner with subagent before sending a message.', 'AGENT_NAME_NOT_FOUND')
      }
      const content: ContentBlock[] = isLead ? await handoff(agent, message, signal) : [{ type: 'text', text: message }]
      const messageId = await ctx.subagents.sendMessage(agent, target, content, { signal })
      exec.concludeTurn()
      return { messageId }
    },
  }))
  return handoff
}
