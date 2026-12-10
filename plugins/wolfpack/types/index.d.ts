export type BandAgent = {
  id: string
  role: string
  task: string
  status: string
  model: string
  tokens: number
  usd: number
  startedAt: number
  endedAt: number
}

/** The lead thread: the session itself. */
export type BandLead = { model: string; usd: number; context: number }

/** How the Brain looks at the band: the open tab, one line or all of it, the page of a table, and the list behind a figure of the board. */
export type BandView = {
  tab: 'board' | 'agents' | 'features' | 'feedback'
  isCompact: boolean
  page: number
  list: '' | 'waiting' | 'blockers' | 'flags' | 'tools'
}

/** The document shown in the pane, or null before the Brain opened one. */
export type BandDoc = { title: string; file: string } | null

/** One document a figure of the board counts: its title, its path under docs/, and why it is counted. */
export type BandItem = { title: string; path: string; what: string }

/** What `check_docs.py --board` printed at the time `at`, or null where the repository has no wolfpack docs system. */
export type BandBoard = {
  at: number
  errors: number
  /** Why the project must be adapted to this wolfpack, or '' when it is on it. */
  adapt: string
  waiting: BandItem[]
  blockers: BandItem[]
  flags: BandItem[]
  tools: BandItem[]
  entries: { title: string; path: string; kind: string; severity: string; created: string }[]
  features: { name: string; path: string; status: string; size: string }[]
} | null

declare module 'claude-code' {
  interface PluginState {
    wolfpack: { agents: BandAgent[]; isHidden: boolean; version: string; lead: BandLead; board: BandBoard; view: BandView; doc: BandDoc }
  }
}
