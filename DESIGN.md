# Design: AI Interview Coach

**World:** interview day at a reception lobby at night. The page is a graphite lobby; content that you read or write sits on white printed card stock (visitor badge, debrief slips, forms). One signal-orange lanyard colour drives every primary action.

## Tokens (`frontend/src/index.css`)

| Role | Value |
|---|---|
| Ground / raised / board | `#14181d` / `#1b2128` / `#0b0e12` |
| Rule on ground | `#2c343e` |
| Text on ground / muted / dim | `#eef1f4` / `#a9b2bc` / `#838e9a` |
| Card / ink / muted / rule / sunk | `#f5f7f9` / `#14181d` / `#515b66` / `#dbe1e7` / `#e8ecf0` |
| Signal (primary action) | `#ff5a1f`, dark ink on top |
| Track colours | Support Ops `#2f7a5b`, Tech Support `#3b5bdb`, Behavioral `#b8456b`, Custom role `#7048e8` |
| Score tones | good `#1f6b4a`, ok `#8f5600`, low `#b9361f` (lighter variants on the dark ground) |

Context variables (`--fg`, `--fg-muted`, `--line`, `--sunk`) default to the dark ground and are swapped inside `.panel`, so buttons and labels work on both.

`data-track="<type>"` on any element sets `--track` for that track's colour.

## Type

- **Archivo** (variable, self-hosted): everything. Display is 800 weight with tight tracking (no tighter than -0.03em).
- **JetBrains Mono** (self-hosted): only for data, such as floor numbers, counts, dates, scores and the character counter.
- Field labels are 12px uppercase with 0.08em tracking. There are no eyebrow labels above headings.

## Components and rules

- **Directory board:** the track picker. It is a radio group, and the selected row is tinted with its track colour.
- **Visitor badge:** hangs on the lanyard, with a track strip, a label grid, punch holes, and the Check in button. On mobile, a sticky check-in bar replaces the badge's button.
- **Punch holes:** show question progress. They are hollow until answered, the current hole is ringed in the track colour, and answered holes are filled.
- **Debrief slip:** a white card with a dashed tear line. The score block shows the overall number in mono with four 1-5 bars.
- **Shapes:** radii are 14px on cards and 10px on controls. Shadows are soft and offset. There are no side-stripe borders, gradient text or glass.
- **Motion:** used once and on purpose:
  - the badge settles on its lanyard when the page loads;
  - the name inks in when the track changes;
  - holes punch;
  - score bars fill.
  - `prefers-reduced-motion` turns all of it off.
