// The band's tiles and tables as SVG, for a surface with a proportional font:
// there a row of text columns does not line up and a long text runs out of the band.
// An SVG has exact columns, real one-pixel lines and a larger type for the values.

export type Tone = 'warning' | 'error' | 'success' | 'suggestion' | undefined
/** One figure of the band: a label, its value and a line under it. */
export type Tile = { key: string; label: string; value: string; sub: string; tone?: Tone }
/** One column of a table: the cells of every row. `isWide` marks the column that takes the room that is left. */
export type Column = { key: string; label: string; cells: string[]; tones?: Tone[]; isWide?: boolean }

export const WIDTH = 760

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif"
// The image cannot read the app's theme, so it follows the system's.
const STYLE =
  `text{font:12px ${FONT};fill:#6e7781}.v{font:600 20px ${FONT};fill:#1f2328}.c{font:13px ${FONT};fill:#1f2328}` +
  `.d{stroke:#1f2328;stroke-opacity:.14}.r{stroke:#1f2328;stroke-opacity:.06}` +
  `.warning{fill:#9a6700}.error{fill:#cf222e}.success{fill:#1a7f37}.suggestion{fill:#0969da}` +
  `@media (prefers-color-scheme:dark){text{fill:#8b949e}.v,.c{fill:#e6e6e6}.d{stroke:#fff;stroke-opacity:.16}.r{stroke:#fff;stroke-opacity:.07}` +
  `.warning{fill:#d29922}.error{fill:#f47067}.success{fill:#57ab5a}.suggestion{fill:#6cb6ff}}`

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
// A text cut to the room it has: an SVG text does not wrap or clip itself.
const fit = (s: string, px: number, perChar: number) => {
  const max = Math.max(1, Math.floor(px / perChar))

  return s.length > max ? `${s.slice(0, Math.max(1, max - 1))}…` : s
}
const svg = (height: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}">` +
  `<style>${STYLE}</style>${body}</svg>`
const line = (cls: string, x1: number, y1: number, x2: number, y2: number) =>
  `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`

/** The tiles in one row: a line above, a line between two tiles, each tile a label, a large value and a note. */
export function tilesSvg(tiles: Tile[]): string {
  const height = 80
  // A tile is as wide as its longest text; together they fill the row.
  const natural = tiles.map(t => Math.max(t.label.length * 6.4, t.value.length * 11, t.sub.length * 6.4) + 30)
  const scale = WIDTH / Math.max(1, natural.reduce((n, w) => n + w, 0))
  let body = line('d', 0, 0.5, WIDTH, 0.5)
  let left = 0

  tiles.forEach((t, i) => {
    const each = (natural[i] ?? 0) * scale
    const x = Math.round(left) + (i === 0 ? 0 : 16)
    const room = each - 26

    if (i > 0) {
      body += line('d', Math.round(left) + 0.5, 14, Math.round(left) + 0.5, height - 6)
    }
    body += `<text x="${x}" y="28">${esc(fit(t.label, room, 6.4))}</text>`
    body += `<text class="v${t.tone ? ` ${t.tone}` : ''}" x="${x}" y="53">${esc(fit(t.value, room, 11))}</text>`
    body += `<text x="${x}" y="72">${esc(fit(t.sub, room, 6.4))}</text>`
    left += each
  })

  return svg(height, body)
}

/** A table: a heading row, a line under it, one row for each cell, and a note when rows were left out. */
export function tableSvg(columns: Column[], more: number): string {
  const rows = columns[0]?.cells.length ?? 0
  const head = 30
  const pitch = 26
  const height = head + rows * pitch + (more > 0 ? 24 : 4)
  // A column is as wide as its longest text. The wide column takes what the others leave.
  const natural = columns.map(c => Math.max(c.label.length, ...c.cells.map(x => x.length)) * 7.2 + 28)
  const fixed = natural.reduce((n, w, i) => (columns[i]?.isWide ? n : n + w), 0)
  const widths = natural.map((w, i) => (columns[i]?.isWide ? Math.max(80, WIDTH - fixed) : w))
  let body = line('d', 0, 0.5, WIDTH, 0.5) + line('d', 0, head + 0.5, WIDTH, head + 0.5)
  let x = 0

  columns.forEach((c, i) => {
    const room = (widths[i] ?? 0) - 20

    body += `<text x="${Math.round(x)}" y="20">${esc(fit(c.label, room, 6.4))}</text>`
    c.cells.forEach((cell, row) => {
      const tone = c.tones?.[row]

      body += `<text class="c${tone ? ` ${tone}` : ''}" x="${Math.round(x)}" y="${head + row * pitch + 18}">${esc(fit(cell, room, 7.2))}</text>`
    })
    x += widths[i] ?? 0
  })
  for (let row = 1; row < rows; row++) {
    body += line('r', 0, head + row * pitch + 0.5, WIDTH, head + row * pitch + 0.5)
  }
  if (more > 0) {
    body += `<text x="0" y="${head + rows * pitch + 16}">+${more} more</text>`
  }

  return svg(height, body)
}
