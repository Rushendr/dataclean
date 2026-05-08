# Design Brief

## Direction

DataClean — Professional JSON formatter with split-screen interface, syntax-highlighted output, and developer-tool focused aesthetic.

## Tone

Clean, focused, minimalist restraint with purposeful color accents for code highlighting—inspired by Linear and Vercel.

## Differentiation

Split-screen split, light input/dark output panes create instant visual clarity between raw and formatted JSON.

## Color Palette

| Token      | OKLCH         | Role                           |
| ---------- | ------------- | ------------------------------ |
| background | 0.99 0.004 260 | Light mode page background     |
| foreground | 0.15 0.01 260 | Light mode text               |
| card       | 1.0 0.0 0     | Light mode card/panel         |
| primary    | 0.55 0.15 280 | Indigo accent, buttons        |
| accent     | 0.55 0.15 280 | Indigo, highlights            |
| destructive | 0.55 0.22 25  | Red, errors                   |
| dark-bg    | 0.09 0.01 260 | Dark mode output pane         |
| syntax-key | 0.55 0.15 280 | Indigo #818cf8                |
| syntax-string | 0.65 0.18 155 | Emerald #34d399           |
| syntax-number | 0.75 0.18 80  | Amber #fbbf24             |
| syntax-boolean | 0.65 0.20 320 | Pink #f472b6              |

## Typography

- Display: Space Grotesk — geometric, modern, logo and headings
- Body: Plus Jakarta Sans — professional, readable UI labels and nav
- Mono: JetBrains Mono — code pane, syntax highlighting, high readability
- Scale: h1 text-3xl font-bold, label text-xs font-semibold, body text-sm

## Elevation & Depth

Minimal shadows; clarity via surface color differentiation—white left pane, dark slate right pane, subtle 1px borders.

## Structural Zones

| Zone    | Background        | Border           | Notes                          |
| ------- | ----------------- | ---------------- | ------------------------------ |
| Header  | oklch(var(--card)) | border-b         | White nav, sticky top          |
| Content | Split grid        | 1px border-b/r   | Left light, right dark         |
| Ad Top  | center/60rem      | —                | Centered ad banner, 960x200px  |
| Ad Bottom | center/60rem    | —                | Centered ad banner, 960x200px  |
| Footer  | oklch(var(--card)) | border-t         | Sticky bottom, footer text     |

## Spacing & Rhythm

Compact editor padding (1rem), 1.5rem ad margins, spacious nav/footer, 6px border-radius for developer tool aesthetic.

## Component Patterns

- Buttons: rounded-md (6px), indigo primary, slate secondary, hover opacity shift
- Input textarea: bg-card, border-input, font-mono, min-height 200px
- Output pre: font-mono, leading-relaxed, syntax-highlight spans
- Badges: text-xs, font-semibold, uppercase tracking-widest

## Motion

- Entrance: fade-in on syntax highlighting (no animation delay)
- Hover: button opacity 0.8→1.0 (transition-smooth 0.3s)
- Decorative: none; focus on functionality

## Constraints

- No gradients, no glow effects
- OKLCH only, no hex or named colors in components
- Monospace in code panes, sans-serif in UI
- Max 960px width for ad banners
- Dark mode primary enabled, light optional

## Signature Detail

Syntax color quartet (indigo keys, emerald strings, amber numbers, pink booleans) creates instant pattern recognition for developers scanning formatted JSON.
