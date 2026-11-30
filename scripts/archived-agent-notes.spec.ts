import { describe, expect, it } from 'vitest'
import {
  extendArchiveManifest,
  isRetiredTranslationArtifact,
  parseArchiveManifest,
  renderArchiveManifest,
  sealsRetiredTranslations,
  validateArchiveArtifacts,
  validateArchiveManifestExtension,
  type ArchiveManifest,
} from './archived-agent-notes.ts'
import { isArchivedAgentNotePath } from './repo-files.ts'

const BASE = '2026-07-26-example'
const PATH = `process/${BASE}.md`

function fixture(): Map<string, Buffer> {
  return new Map([
    [PATH, Buffer.from('# Agent Note: Example\n\nStatus: implemented\nArchived: 2026-07-26\n\n## Problem\n\nExample.\n')],
  ])
}

describe('archived Agent Notes', () => {
  it('recognizes archived paths with POSIX and Windows separators', () => {
    expect(isArchivedAgentNotePath('.agents/notes/archived/process/example.md')).toBe(true)
    expect(isArchivedAgentNotePath('.agents\\notes\\archived\\process\\example.md')).toBe(true)
    expect(isArchivedAgentNotePath('.agents/notes/implemented/process/example.md')).toBe(false)
  })

  it('accepts one implemented note with valid archive metadata', () => {
    expect(validateArchiveArtifacts(fixture())).toEqual([])
  })

  it.each(['# Agent Note：Example', '# Historical decision'])('preserves historical formatting: %s', (title) => {
    const artifacts = fixture()
    artifacts.set(PATH, Buffer.from(`${title}\nStatus: implemented\nArchived: 2026-07-26\n`))
    expect(validateArchiveArtifacts(artifacts)).toEqual([])
  })

  it.each([
    ['Status: proposed\nArchived: 2026-07-26', /requires `Status: implemented`/],
    ['Status: implemented\n\nArchived: 2026-07-26', /immediately after the status/],
    ['Status: implemented\nArchived: 2026-02-30', /valid date/],
    ['Status: implemented\nArchived: 2026-07-25', /predates the note filename/],
    ['Archived: 2026-07-26\nStatus: implemented\nTBD', /immediately after the status/],
  ])('rejects invalid archive metadata: %s', (metadata, error) => {
    const artifacts = fixture()
    artifacts.set(PATH, Buffer.from(`# Historical decision\n${metadata}\n`))
    expect(validateArchiveArtifacts(artifacts).join('\n')).toMatch(error)
  })

  it.each([
    `process/${BASE}.zh.md`,
    `process/${BASE}.i18n.yaml`,
    `process/${BASE}.txt`,
    `process/notes.md`,
    `unknown/${BASE}.md`,
  ])('rejects an archived artifact outside the English note layout: %s', (path) => {
    const artifacts = fixture()
    artifacts.set(path, Buffer.from('# Agent Note: Example\n\nStatus: implemented\nArchived: 2026-07-26\n'))
    expect(validateArchiveArtifacts(artifacts).join('\n')).toMatch(path.startsWith('unknown/') ? /unknown Agent Note kind/ : /expected \{kind\}\/yyyy-mm-dd-topic\.md/)
  })

  it('extends the manifest without permitting a sealed change or removal', () => {
    const artifacts = fixture()
    const empty: ArchiveManifest = { version: 1, files: {} }
    const first = extendArchiveManifest(empty, artifacts)
    expect(first.errors).toEqual([])
    expect(first.added).toEqual([PATH])

    const sealed: ArchiveManifest = { version: 1, files: first.files }
    const changed = new Map(artifacts)
    changed.set(PATH, Buffer.from('changed'))
    expect(extendArchiveManifest(sealed, changed).errors).toEqual([`${PATH}: sealed content hash changed`])
    changed.delete(PATH)
    expect(extendArchiveManifest(sealed, changed).errors).toContain(`${PATH}: sealed artifact is missing`)
  })

  it('rejects replacing manifest seals alongside changed archive content', () => {
    const artifacts = fixture()
    const initial = extendArchiveManifest({ version: 1, files: {} }, artifacts)
    const baseline: ArchiveManifest = { version: 1, files: initial.files }
    const changedArtifacts = new Map(artifacts)
    changedArtifacts.set(PATH, Buffer.from('changed'))
    const replacement = extendArchiveManifest({ version: 1, files: {} }, changedArtifacts)
    const current: ArchiveManifest = { version: 1, files: replacement.files }

    expect(extendArchiveManifest(current, changedArtifacts).errors).toEqual([])
    expect(validateArchiveManifestExtension(baseline, current)).toEqual([`${PATH}: sealed manifest hash changed`])
    expect(validateArchiveManifestExtension(baseline, { version: 1, files: {} })).toContain(
      `${PATH}: sealed manifest entry is missing`,
    )
  })

  it('migrates a manifest that still seals retired translation artifacts exactly once', () => {
    const artifacts = fixture()
    const english = extendArchiveManifest({ version: 1, files: {} }, artifacts).files[PATH]!
    const legacy: ArchiveManifest = {
      version: 1,
      files: {
        [PATH]: 'sha256:' + '1'.repeat(64),
        [`process/${BASE}.zh.md`]: 'sha256:' + '2'.repeat(64),
        [`process/${BASE}.i18n.yaml`]: 'sha256:' + '3'.repeat(64),
      },
    }
    expect(sealsRetiredTranslations(legacy)).toBe(true)
    expect(isRetiredTranslationArtifact(`process/${BASE}.zh.md`)).toBe(true)
    expect(isRetiredTranslationArtifact(PATH)).toBe(false)

    const unchecked = extendArchiveManifest(legacy, artifacts)
    expect(unchecked.errors).toEqual([`${PATH}: sealed content hash changed`])
    expect(unchecked.retired).toEqual([`process/${BASE}.i18n.yaml`, `process/${BASE}.zh.md`])

    const migrated = extendArchiveManifest(legacy, artifacts, true)
    expect(migrated.errors).toEqual([])
    expect(migrated.files).toEqual({ [PATH]: english })
    expect(migrated.resealed).toEqual([PATH])
    const current: ArchiveManifest = { version: 1, files: migrated.files }
    expect(sealsRetiredTranslations(current)).toBe(false)
    expect(validateArchiveManifestExtension(legacy, current)).toEqual([])
    expect(validateArchiveManifestExtension(legacy, { version: 1, files: {} })).toEqual([`${PATH}: sealed manifest entry is missing`])
    expect(validateArchiveManifestExtension(legacy, legacy)).toEqual([
      `process/${BASE}.zh.md: retired translation artifact must not be sealed`,
      `process/${BASE}.i18n.yaml: retired translation artifact must not be sealed`,
    ])

    const later = new Map(artifacts)
    later.set(PATH, Buffer.from('changed'))
    expect(extendArchiveManifest(current, later, false).errors).toEqual([`${PATH}: sealed content hash changed`])
    expect(validateArchiveManifestExtension(current, {
      version: 1, files: extendArchiveManifest({ version: 1, files: {} }, later).files,
    })).toEqual([`${PATH}: sealed manifest hash changed`])
  })

  it('accepts only the authorized seal transition for the Figma-link removal', () => {
    const path = 'feature/2026-08-10-durable-workflow-runs-in-chat.md'
    const before = 'sha256:f9f5290cd880908d17b1080ae5776f22e182f5253471f90cf8bead418b33b502'
    const after = 'sha256:6018de4a89ca99d6cbfd618aff1c8136b23d8e4854a30f7b12a602f0417cbdc2'
    const manifest = (hash: string): ArchiveManifest => ({ version: 1, files: { [path]: hash } })
    expect(validateArchiveManifestExtension(manifest(before), manifest(after))).toEqual([])
    expect(validateArchiveManifestExtension(manifest(after), manifest(before))).toEqual([
      `${path}: sealed manifest hash changed`,
    ])
    expect(validateArchiveManifestExtension(manifest(before), manifest('sha256:' + '0'.repeat(64)))).toHaveLength(1)
    expect(validateArchiveManifestExtension(manifest('sha256:' + '0'.repeat(64)), manifest(after))).toHaveLength(1)
    expect(validateArchiveManifestExtension(manifest(before), { version: 1, files: {} })).toHaveLength(1)
    expect(validateArchiveManifestExtension(
      { version: 1, files: { 'process/other.md': before } },
      { version: 1, files: { 'process/other.md': after } },
    )).toHaveLength(1)
  })

  it('round-trips the deterministic manifest schema', () => {
    const content = renderArchiveManifest({ 'process/z.md': `sha256:${'a'.repeat(64)}` })
    expect(parseArchiveManifest(content)).toEqual({
      version: 1,
      files: { 'process/z.md': `sha256:${'a'.repeat(64)}` },
    })
  })
})
