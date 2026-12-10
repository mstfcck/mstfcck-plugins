import { expect, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

const BAND = {
  plugin: 'wolfpack',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: true,
    maxRows: 8,
    bodyColumns: 120,
    scroll: { offset: 0, bodyRows: 8 },
    view: {},
  },
} as const

const AGENTS = [
  { id: 'a1', role: 'developer', task: 'add the slug command', status: 'completed', model: 'sonnet-5-5', tokens: 41000, usd: 0.12, startedAt: 0, endedAt: 65000 },
  { id: 'a2', role: 'code-reviewer', task: 'review the branch', status: 'running', model: 'opus-5-5', tokens: 1250000, usd: 0.4, startedAt: 0, endedAt: 0 },
]
const LEAD = { model: 'fable-5-2', usd: 2.58, context: 41.2 }
const VERSION = '0.20.0'
const BOARD = {
  version: '0.20.0',
  waiting: 2,
  blockers: 1,
  tools: 0,
  feedback: 1,
  entries: [{ title: 'The hook blocked a docs-only role wrongly', path: 'wolfpack/feedback/20261203/hook-blocked.md', kind: 'check-wrong', severity: 'medium', created: '2026-12-03' }],
  features: [
    { name: 'export-csv', path: 'backlog/features/20261201/export-csv.md', status: 'building', size: 'M' },
    ...Array.from({ length: 7 }, (_, i) => ({ name: `idea-${i}`, path: `backlog/features/20261201/idea-${i}.md`, status: 'idea', size: 'S' })),
  ],
}

const STATUS = `---
type: status
---
# Status

## Waiting for the Brain
| Document | Type | Status | Created |
|---|---|---|---|
| ["Search without a server"](decisions/20261205/search-without-a-server.md) | decision | proposed | 2026-12-05 |

## Features
| Feature | Status | Size | Security | Privacy | Performance | Merge | Still missing for the next stage |
|---|---|---|---|---|---|---|---|
| ["Note search"](backlog/features/20261205/note-search.md) | evaluating | S | none | none | none | brain | - |

## Blockers and flags
None.

## Debt
- tooling, gap: Accessibility check on web ([Tooling](tooling.md))
- [An issue](backlog/issues/20261205/an-issue.md)

## wolfpack feedback
None.

## Health
- Open issues: 1
`

const stateOf = (view: { tab: string; isCompact: boolean; isAll?: boolean }) => (_: unknown, e: { key: string }) => ({
  value: {
    value:
      e.key === 'agents' ? AGENTS : e.key === 'lead' ? LEAD : e.key === 'board' ? BOARD : e.key === 'version' ? VERSION : e.key === 'view' ? view : false,
    version: 1,
  },
})

// A label (its last use: a tab can have the same name) and the texts drawn after it: a tile is three texts, a column is its heading and one text for each row.
const texts = async (ui: { findAll: (q: { type: 'Text' }) => Promise<{ text?: string }[]> }) =>
  (await ui.findAll({ type: 'Text' })).map(x => x.text)
const from = (all: (string | undefined)[], label: string, n: number) => all.slice(all.lastIndexOf(label), all.lastIndexOf(label) + n)

test('the board tab shows each figure as a tile', async ($, on) => {
  on('state.get', stateOf({ tab: 'board', isCompact: false }))
  on('clock.now', () => ({ value: 70000 }))

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const all = await texts(ui)
  const tile = (label: string) => from(all, label, 3)

  expect((await ui.find({ type: 'Link' }))?.props).toMatchObject({ label: 'Wolfpack 0.20.0', href: 'https://github.com/mstfcck/mstfcck-plugins' })
  expect(tile('waits for you')).toEqual(['waits for you', '2', 'to decide'])
  expect(tile('blockers')).toEqual(['blockers', '1', 'open flags'])
  expect(tile('lead')).toEqual(['lead', '$2.58', 'fable-5-2  ·  41% context'])
  expect(tile('agents')).toEqual(['agents', '1 working', '1 done  ·  $0.52'])
  await ui.unmount()
})

test('on the desktop the tiles and the tables are one drawing each, with the figures as its text', async ($, on) => {
  let tab = 'board'
  on('state.get', (_, e) => stateOf({ tab, isCompact: false })(_, e))
  on('clock.now', () => ({ value: 70000 }))

  const drawing = async () => {
    const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
    const found = await ui.find({ type: 'Svg' })
    await ui.unmount()

    return { source: String(found?.props.source), alt: String(found?.props.alt) }
  }

  const tiles = await drawing()
  expect(tiles.alt).toBe('waits for you 2, blockers 1, tools not ready 0, lead $2.58, agents 1 working')
  expect(tiles.source).toContain('<text class="v warning"')
  expect(tiles.source).toContain('>$2.58</text>')

  tab = 'agents'
  const table = await drawing()
  expect(table.alt).toBe(
    'works code-reviewer opus-5-5 review the branch 1.25M $0.40 1m 10s; done developer sonnet-5-5 add the slug command 41k $0.12 1m 5s',
  )
  expect(table.source).toContain('>code-reviewer</text>')
})

test('the agents tab is a table, the working agent first', async ($, on) => {
  on('state.get', stateOf({ tab: 'agents', isCompact: false }))
  on('clock.now', () => ({ value: 70000 }))

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const all = await texts(ui)
  const column = (label: string) => from(all, label, 3)

  expect(column('State')).toEqual(['State', 'works', 'done'])
  expect(column('Role')).toEqual(['Role', 'code-reviewer', 'developer'])
  expect(column('Model')).toEqual(['Model', 'opus-5-5', 'sonnet-5-5'])
  expect(column('Tokens')).toEqual(['Tokens', '1.25M', '41k'])
  expect(column('Time')).toEqual(['Time', '1m 10s', '1m 5s'])
  await ui.unmount()
})

test('the features tab lists the features, the one in work first, each a button, with the rest behind Show all', async ($, on) => {
  let isAll = false
  on('state.get', (_, e) => stateOf({ tab: 'features', isCompact: false, isAll })(_, e))
  on('clock.now', () => ({ value: 70000 }))

  const mounted = async () => {
    const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
    const found = { all: await texts(ui), rows: (await ui.findAll({ type: 'Button' })).filter(x => x.key?.startsWith('open-')).map(x => x.props.label), more: (await ui.find({ type: 'Button', key: 'all' }))?.props.label }
    await ui.unmount()

    return found
  }

  const some = await mounted()
  expect(some.all.slice(2, 7)).toEqual(['Feature', 'Status', 'Size', 'building', 'M'])
  expect(some.rows).toEqual(['export-csv', 'idea-0', 'idea-1', 'idea-2'])
  expect(some.more).toBe('+4 more  ·  Show all 8')

  isAll = true
  const every = await mounted()
  expect(every.rows).toHaveLength(8)
  expect(every.more).toBe('Show fewer')
})

// A started session in /repo: the board comes from STATUS, the lead from the session, and no agent has run.
const start = async ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1]) => {
  on('command.register', () => ({ value: { command: 'wolfpack-band' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('clock.now', () => ({ value: 1000 }))
  on('agent.list', () => ({ value: [] }))
  on('session.usage', () => ({
    value: { startedAt: 0, context: { window: 200000, percent: 12 }, rateLimits: [], cost: { usd: 1.5 } },
  }))
  on('session.model', () => ({ value: 'claude-fable-5-2' }))
  on('session.repo', () => ({ value: { root: '/repo', remote: null, internal: false, name: null } }))
  on('fs.exists', (_, e) => ({ value: e.path === '/repo/docs/status.md' }))
  on('fs.read', (_, e) => ({ value: e.path.endsWith('plugin.json') ? '{"version":"9.9.9"}' : STATUS }))

  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
}

test('the feedback tab lists the open entries, copies the report and links to the issue form', async ($, on) => {
  const copied: string[] = []
  on('state.get', stateOf({ tab: 'feedback', isCompact: false }))
  on('clock.now', () => ({ value: 70000 }))
  on('session.repo', () => ({ value: { root: '/repo', remote: null, internal: false, name: null } }))
  on('process.run', (_, e) => ({
    value: { exitCode: 0, stdout: `report by ${e.argv.join(' ')}`, stderr: '', isStdoutTruncated: false, isStderrTruncated: false },
  }))
  on('ui.copy', (_, e) => {
    copied.push(e.text)

    return { value: { isCopied: true } }
  })
  on('ui.toast', () => ({ value: undefined }))

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const all = await texts(ui)

  expect(all.slice(2, 9)).toEqual(['Entry', 'Kind', 'Severity', 'Created', 'check-wrong', 'medium', '2026-12-03'])
  expect((await ui.find({ type: 'Button', key: 'open-0' }))?.props.label).toBe('The hook blocked a docs-only role wrongly')
  expect(all).toContain('⚠ Read every entry before you send it')
  expect((await ui.find({ type: 'Button', key: 'feedback' }))?.props.label).toBe('Feedback 1')
  expect((await ui.findAll({ type: 'Link' }))[1]?.props.href).toBe(
    'https://github.com/mstfcck/mstfcck-plugins/issues/new?title=wolfpack%200.20.0%20feedback',
  )
  await ui.press({ key: 'copy-report' })
  expect(copied).toEqual(['report by python3 /repo/docs/_tools/check_docs.py --feedback /repo'])
  await ui.unmount()
})

test('Compact makes the band one line, and Details opens it again', async ($, on) => {
  await start($, on)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  await ui.press({ key: 'compact' })
  expect(await texts(ui)).toEqual(['●', 'waits for you 1', 'blockers 0', 'lead $1.50', 'context 12%', 'agents 0 working'])
  await ui.press({ key: 'details' })
  expect(await texts(ui)).toContain('tools not ready')
  await ui.unmount()
})

test('a session start reads the board, the lead model and the cost', async ($, on) => {
  const opened: string[] = []
  on('ui.open', (_, e) => {
    opened.push(`${e.id}: ${e.title}`)

    return { value: { isPlaced: true } }
  })
  await start($, on)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const all = await texts(ui)

  expect((await ui.find({ type: 'Link' }))?.props.label).toBe('Wolfpack 9.9.9')
  expect(from(all, 'waits for you', 2)[1]).toBe('1')
  expect(from(all, 'blockers', 2)[1]).toBe('0')
  expect(from(all, 'tools not ready', 2)[1]).toBe('1')
  expect(from(all, 'lead', 3)).toEqual(['lead', '$1.50', 'fable-5-2  ·  12% context'])
  await ui.press({ key: 'features' })
  await ui.press({ key: 'open-note-search' })
  expect(opened).toEqual(['wolfpack-document: note-search'])
  await ui.unmount()
})

test('with no docs system and no agent the band is one line', async ($, on) => {
  on('clock.now', () => ({ value: 1000 }))

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })

    expect(await texts(ui)).toEqual([
      '●',
      'no docs system in this folder',
      'lead $0.00',
    ])
    await ui.unmount()
  }
})
