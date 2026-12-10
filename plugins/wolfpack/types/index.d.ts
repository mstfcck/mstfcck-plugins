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

/** How the Brain looks at the band: the open tab, and one line or all of it. */
export type BandView = { tab: 'board' | 'agents' | 'features' | 'feedback'; isCompact: boolean; isAll: boolean }

/** The document shown in the pane, or null before the Brain opened one. */
export type BandDoc = { title: string; file: string } | null

/** What docs/status.md says, or null where the repository has no wolfpack docs system. */
export type BandBoard = {
  version: string
  waiting: number
  blockers: number
  tools: number
  feedback: number
  entries: { title: string; path: string; kind: string; severity: string; created: string }[]
  features: { name: string; path: string; status: string; size: string }[]
} | null

declare module 'claude-code' {
  interface PluginState {
    wolfpack: { agents: BandAgent[]; isHidden: boolean; version: string; lead: BandLead; board: BandBoard; view: BandView; doc: BandDoc }
  }
}
