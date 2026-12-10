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
  at: 70000,
  errors: 0,
  adapt: '',
  waiting: [
    { title: 'Search without a server', path: 'decisions/20261205/search-without-a-server.md', what: 'decide: decision' },
    { title: 'Note search', path: 'architecture/20261205/note-search.md', what: 'approve: tech-design, draft' },
  ],
  blockers: [{ title: 'Note search', path: 'verification/qa/20261205/note-search.md', what: 'qa-report: failed' }],
  flags: [],
  tools: [],
  entries: [{ title: 'The hook blocked a docs-only role wrongly', path: 'wolfpack/feedback/20261203/hook-blocked.md', kind: 'check-wrong', severity: 'medium', created: '2026-12-03' }],
  features: [
    { name: 'export-csv', path: 'backlog/features/20261201/export-csv.md', status: 'building', size: 'M' },
    ...Array.from({ length: 7 }, (_, i) => ({ name: `idea-${i}`, path: `backlog/features/20261201/idea-${i}.md`, status: 'idea', size: 'S' })),
  ],
}

// What `check_docs.py --board` prints for a small project.
const PRINTED = JSON.stringify({
  waiting: [{ title: 'Search without a server', path: 'decisions/20261205/search-without-a-server.md', what: 'decide: decision' }],
  blockers: [],
  flags: [{ title: 'Note search', path: 'backlog/features/20261205/note-search.md', what: 'for developer: the index is not saved', role: 'developer' }],
  tools: [{ title: 'Tooling', path: 'tooling.md', what: 'gap: Accessibility check on web' }],
  features: [{ title: 'Note search', name: 'note-search', path: 'backlog/features/20261205/note-search.md', status: 'evaluating', size: 'S' }],
  feedback: [],
  errors: 2,
  wolfpack: { project: '0.27.1', plugin: '9.9.9', differs: [] },
  adaptation: { archived: 0, status: '' },
})

const stateOf = (view: { tab: string; isCompact: boolean; page?: number; list?: string }) => (_: unknown, e: { key: string }) => ({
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
  expect(tile('waits for you')).toEqual(['waits for you', '2', '1 decide  ·  1 approve'])
  expect(tile('blockers')).toEqual(['blockers', '1', 'to clear'])
  expect(tile('flags')).toEqual(['flags', '0', 'open'])
  expect(all.some(x => /^as of \d\d:\d\d$/.test(x ?? ''))).toBe(true)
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
  expect(tiles.alt).toBe('waits for you 2, blockers 1, flags 0, tools 0, lead $2.58, agents 1 working')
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

test('the features tab is a page of the list, the feature in work first, with a button for each row and for the next page', async ($, on) => {
  let page = 0
  on('state.get', (_, e) => stateOf({ tab: 'features', isCompact: false, page })(_, e))
  on('clock.now', () => ({ value: 70000 }))

  const mounted = async () => {
    const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
    const all = await texts(ui)
    const found = { all, opens: (await ui.findAll({ type: 'Button' })).filter(x => x.key?.startsWith('open-')).map(x => x.props.label) }
    await ui.unmount()

    return found
  }

  const one = await mounted()
  expect(from(one.all, '#', 4)).toEqual(['#', '1', '2', '3'])
  expect(from(one.all, 'Feature', 4)).toEqual(['Feature', 'export-csv', 'idea-0', 'idea-1'])
  expect(from(one.all, 'Status', 2)).toEqual(['Status', 'building'])
  expect(one.all).toContain('1–3 of 8')
  expect(one.opens).toEqual(['1', '2', '3'])

  page = 2
  const three = await mounted()
  expect(from(three.all, 'Feature', 3)).toEqual(['Feature', 'idea-5', 'idea-6'])
  expect(three.all).toContain('7–8 of 8')
  expect(three.opens).toEqual(['7', '8'])
})

// A started session in /repo: the board comes from the checker, the lead from the session, and no agent has run.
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
  on('fs.exists', (_, e) => ({ value: e.path === '/repo/docs/_tools/check_docs.py' }))
  on('fs.read', () => ({ value: '{"version":"9.9.9"}' }))
  on('process.run', (_, e) => ({
    value: { exitCode: e.argv.join(' ').endsWith('/skills/docs-system/scripts/check_docs.py --board /repo') ? 0 : 1, stdout: PRINTED, stderr: '', isStdoutTruncated: false, isStderrTruncated: false },
  }))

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

  expect(from(all, 'Entry', 2)).toEqual(['Entry', 'The hook blocked a docs-only role wrongly'])
  expect(from(all, 'Kind', 2)).toEqual(['Kind', 'check-wrong'])
  expect((await ui.find({ type: 'Button', key: 'open-1' }))?.props.label).toBe('1')
  expect(all.some(x => x?.startsWith('⚠ An AI wrote these.'))).toBe(true)
  expect((await ui.find({ type: 'Button', key: 'feedback' }))?.props.label).toBe('Feedback 1')
  expect((await ui.findAll({ type: 'Link' }))[1]?.props.href).toBe(
    'https://github.com/mstfcck/mstfcck-plugins/issues/new?title=wolfpack%200.20.0%20feedback',
  )
  await ui.press({ key: 'copy-report' })
  expect(copied[0]).toMatch(/^report by python3 .*\/skills\/docs-system\/scripts\/check_docs\.py --feedback \/repo$/)
  await ui.unmount()
})

test('Compact makes the band one line, and Details opens it again', async ($, on) => {
  await start($, on)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  await ui.press({ key: 'compact' })
  expect(await texts(ui)).toEqual(['●', 'waits for you 1', 'blockers 0', 'lead $1.50', 'context 12%', 'agents 0 working'])
  await ui.press({ key: 'details' })
  expect(await texts(ui)).toContain('tools')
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
  expect(from(all, 'flags', 2)[1]).toBe('1')
  expect(from(all, 'tools', 2)[1]).toBe('1')
  expect(all).toContain('docs check: 2 errors')
  expect(all).toContain('adapt: the project is on wolfpack 0.27.1, start the adapter')
  expect(from(all, 'lead', 3)).toEqual(['lead', '$1.50', 'fable-5-2  ·  12% context'])
  await ui.press({ key: 'features' })
  await ui.press({ key: 'open-1' })
  expect(opened).toEqual(['wolfpack-document: note-search'])
  await ui.unmount()
})

test('a figure of the board opens the list of the documents it counts, and each one opens', async ($, on) => {
  const opened: string[] = []
  on('ui.open', (_, e) => {
    opened.push(`${e.id}: ${e.title}`)

    return { value: { isPlaced: true } }
  })
  await start($, on)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  expect((await ui.findAll({ type: 'Button' })).filter(x => x.key?.startsWith('list-')).map(x => x.props.label)).toEqual([
    'Waits for you 1',
    'Blockers 0',
    'Flags 1',
    'Tools not ready 1',
  ])
  await ui.press({ key: 'list-flags' })
  const all = await texts(ui)
  expect(from(all, 'Flags', 2)).toEqual(['Flags', 'Note search'])
  expect(from(all, 'What', 2)).toEqual(['What', 'for developer: the index is not saved'])
  expect(all).not.toContain('waits for you')
  await ui.press({ key: 'open-1' })
  expect(opened).toEqual(['wolfpack-document: Note search'])
  await ui.press({ key: 'back' })
  expect(await texts(ui)).toContain('waits for you')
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
