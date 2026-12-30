# Interface

[← docs index](README.md)

How to find things: the top bar, search, keys, panels and the in-app docs.

## The top bar

![The menu bar with the export menu open](img/menubar.png)

Three rows, the same in every tab:

| Row | What's on it |
|---|---|
| menu bar | the tabs · undo / redo · clip / record · replay (edit in the replay tab, stop a loaded replay file) · export / import · search, panel, layout, keys, debug, docs, hints, sound, effects |
| transport | pause, rewind, step back, step, restart, speed, scrub, loop (the same in every mode) |
| toolbar | the mode's own tools in labelled groups, in the same order on every tab: view, what you work on (scenario, fighters, moves…), the tab's tools, **show** (overlays), **panels** (tables over the stage: click again, × or Esc closes; each tab keeps its own). It keeps to one row: the groups that don't fit hide behind **… n more** at its end, which unfolds every row (click **less** to fold it back; ⌘K **toolbar: all rows** / **one row**) |

### Export and import

**export** and **import** each open a small menu; every item has a small **copy** / **paste** button beside it too, for the clipboard instead of a file:

| Item | What's in the file |
|---|---|
| character | the current character (a diff against its built-in; **full** for the whole definition; **code** for `src/engine/chars/<name>.js`, see [Characters in code](characters.md)) |
| settings | every setting changed from its default (the debug views left out) |
| everything | your edited and new characters, the changed settings, your scenarios and your keys, as one JSON file |
| replay | **export**: the play fight so far (needs one running); **import**: play a saved replay file in play — the **replay** group's **stop** button (disabled until one is loaded) returns to the live fight |

- Importing **everything** asks first.
- A broken character in the file loads nothing.
- Settings take any number. Outside a setting's usual range the value box turns amber, far outside it red: the fight may get unstable.
- **import → compare…** compares a settings or everything file with the current settings, without loading it (below).
- The character tab also has its own **suggest for the roster** row: proposes the character via a GitHub issue with the exported file attached, no local git needed — see [Contributing to the roster](roster-contributing.md).

### Compare settings

![Compare settings](img/compare.png)

The **compare** stage panel (the **panels** group in experiment, **import → compare…**, or ⌘K **compare settings**) lists two sets of settings side by side.

- **A** and **B** are each the current settings, a preset, or a settings or everything file (only its settings are read).
- Each row is a setting that differs: its group, name (hover for what it does), A, B, B − A for numbers, and the default. **all** lists every setting; the filter finds settings by name or group.
- **use A** / **use B** on a row sets that value, and **use all A** / **use all B** takes a whole side. ⌘Z undoes.
- **copy** puts the differences on the clipboard as text: `- key: A` and `+ key: B` lines.
- To watch the difference, the experiment tab's **compare** kind plays the same fight with A and with B side by side ([modes](modes.md#compare-a-and-b)).

### Interface scale

The magnifying-glass button in the menu bar zooms the whole page bigger or smaller (0.6–1.8×) — the fight itself always fills its own space at full sharpness at any scale. Saved in this browser.

### Layouts

![The layout popup](img/layout.png)

The layout button (four squares) in the menu bar. Each tab remembers its own layout as you go: which toolbar groups and side sections are shown and in what order, which overlays are on, which side sections are folded, which show **more**, whether the side panel is shown, and the sizes (below). **buttons**, at the top, is the one row that isn't per-tab: it's the whole app.

| Row or button | Does |
|---|---|
| buttons | **icon and text** (every button as authored) or **icon only** (text dropped from any button that has both an icon and text; the full name still shows on hover). Applies everywhere, including the menu bar |
| toolbar | shows or hides each toolbar group of this tab; drag one onto another to put it before that one, or onto **toolbar** to put it last |
| side panel | shows or hides the whole side panel, and each of its sections; hovering a section heading shows a **×** that hides it too; drag to reorder, as for the toolbar |
| overlays | the same overlay toggles as the toolbar's **show** group |
| use | switches to another named layout; changes are kept in the one in use |
| save as… | copies this layout (every tab) under a new name and uses it |
| reset tab | this tab back to how it starts, in this layout |
| reset all | every tab back to how it starts, in this layout |
| delete | deletes the layout in use (not the default) |

The **show** group in the toolbar holds the overlays, always in this order; each tab has the ones that apply to it:

| Toggle | Draws |
|---|---|
| meter | the frame meter (kept per tab) |
| inputs | your inputs in numpad notation, in play (kept per tab) |
| boxes | the hitboxes and hurtboxes (setting `boxes`) |
| ghost | the keyframe pose as a ghost (setting `ghost`) |
| colours | bones coloured by role, in the editors (kept per tab) |
| hud | health and stun bars, dizzy stars, callouts and the hit counter (setting `hud`; `hudPos` moves the bars to the top of the screen instead of over each fighter's head) |
| labels | each fight's label and stats line (setting `labels`) |
| timer | an elapsed match clock (mm:ss), counting up from the round's start (setting `timer`) |

**Sizes**, kept per tab too:

- Drag the side panel's left edge to set its width (220–560 px); double-click it for the default 300.
- In animate and character, drag the boundary between the editor and the preview to share the stage between them.

**side options** (in the layout popup, the same in every tab) arrange the side panel:

| option | default | what it does |
|---|---|---|
| grouped settings | on | the settings sections fold into five groups: movement, combat, defense, modes, look (a search still opens them) |
| selection first | on | the section for what is selected moves to the top: the bone (character), the key (animate), the selection (replay) |
| sticky headings | on | the heading of the section you scroll through stays at the top of the panel |
| all variables | off | every variable shown in every section, without the **n more** buttons |
| one open | editors | one section open at a time: off, in character and animate (editors), or in every tab |

⌘K has them too (**side panel: …**).

The replay tab starts with its toolbar's **types** group hidden, since its side panel has the same section; show it in the layout popup. ⌘K finds **hide toolbar group: …** and **hide side section: …** (or **show**) for the parts of the tab you are on.

### Debug

![The debug popup](img/debug.png)

The debug button (the red chart icon, upper right, in every tab) opens the debug popup:

- the **ghost**, **boxes**, **hud** and **labels** switches;
- the build, engine version, frame rate, and the shown fight's seed, frame, state hash and fighters;
- **report a bug**: copies that plus the settings changed from default, and opens a new GitHub issue to paste it into;
- **reset settings**: every setting back to its default (⌘Z undoes);
- **factory reset**;
- **github**: opens the stick2 repository in a new tab.

The **scope** bone and the **monitor** (the scope bone's target angle, grey, against the drawn one, red, or health / stun / speed over time, with the fight's stats) moved to the [experiment](modes.md#experiment) tab's side panel — they're for watching a curve change as you sweep or breed a setting, not for debugging as such.

## In-app docs

The docs button (ⓘ) in the top bar opens interactive docs over the app. ⌘K finds them too, and so does **docs** in any panel heading's ⓘ.

- **Guide:** topics with live demo fights: pause, step, restart, or **try it in play**. The demos always run on the default settings and the built-in stick, so your edits can't break them; try it uses yours.
- **Reference:** generated from the app's own tables: every setting group with its defaults, move flags and properties, heights, input slots, easing (an animated curve per curve type), and the keyboard as bound now.
- **Live views:** a topic about a tool (the character editor, rig tools, the move editor, testing moves, key events, effects, experiment, embedding, layouts, compare, clips, sound, movelist, hit flags) shows that tool live under its text: the app itself in a view-only [embed](embed.md) (`readonly=1`, nothing kept), opened where the topic points. **open** takes you there in the app to edit.
- Everything is searchable.

| A guide topic with its live view |
| --- |
| ![The character editor topic, with the editor live underneath](img/docsview.png) |

| A guide topic, with its live demos |
| --- |
| ![A guide topic, with its live demos](img/docspanel.png) |

Links:

| Address | Opens |
|---|---|
| `docs.html` | the docs as a page of their own (same as `index.html#docs`) |
| `docs.html#weapons` | one topic |
| `index.html#mode=animate` | a mode |
| `kitchen-sink.html` | every shared UI component on one page (same as `index.html#kitchensink`), for checking a theme change or hunting a visual bug |

## Search

![The command palette](img/palette.png)

### Command palette

⌘K / Ctrl+K, or the magnifier top right. Type to find:

- a mode, a tool on the current toolbar or in a bar under the preview, or a key action;
- a table: the move table, input table, combos, sounds and tracker (over the character tab there, else in animate), the bone table (in the character tab), compare settings;
- a layout by name, reset layout, reset settings, factory reset;
- **netplay** (opens the play tab's netplay section), **netplay: host** (opens a lobby and makes an invite), **netplay: chat** (focuses the lobby chat) and **netplay: scan** (reads an invite or answer QR code with the camera);
- **netplay: replays** (a server's saved fights), **check for update**, **copy embed link**, **suggest this character** (opens a roster issue) and **kitchen sink** (every UI component on one page);
- a character, a move (opens it in animate) or a setting (searches the settings panel for it; from the gallery it goes to play).

↑ ↓ pick, Enter runs, Esc closes.

### Settings search

The box at the top of the settings panel: fuzzy search over the variable names and groups; plain text also matches tooltips. Esc clears.

## Keys and macros

The **keys** button (⌨) in the top bar shows every key and lets you rebind them, in collapsible groups: fight, transport, view, modes, animate, character. A search box fuzzy-filters the actions by name or tip. Saved in the browser.

| The keys popup |
| --- |
| ![The keys popup](img/keys.png) |

**Macros:** one key presses a sequence such as `2, 3, 6P`: numpad directions + P / K, with waits like `0.1`.

**Custom binds:** a key for any app function, not just the fixed actions above — a mode, toolbar tool, table, layout toggle, character, move or setting, the same things ⌘K finds. Type to find one (the same fuzzy ranking as the palette), pick it, then press a key for it; re-key or delete it like a macro. `reset keys` clears these too.

### Keys depend on where you are

| Where | Letters belong to | Shortcuts |
|---|---|---|
| a fight (play) | the fighter | take ⇧: ⇧P pause, ⇧N step, ⇧V rewind, ⇧R restart, ⇧H panel, ⇧B boxes, ⇧G ghost; 1–6 switch modes |
| the editors (gallery, impact, character, animate) | shortcuts | the plain key: P, N, R, H, `,` `.` frame, ⇧← ⇧→ key, Space play, O onion, I aim, Del delete; fight keys and macros do nothing |

- The keys panel heads each group with its context and marks keys that clash within one.
- Keys never reach the fight while a slider or text field has focus.
- A slider's value beside it can be typed: Enter sets it (kept within the slider's range, finer steps allowed), Esc cancels.
- A button clicked with the mouse lets go of focus, so Space doesn't press it again.

## Panels

### Headings

Every heading carries its buttons on the right, in the same place:

- **Things** (character, bones, stance, moves) get their actions always in the same order, with the same icons: new · random · copy · rename · revert · delete · import · export.
- **Groups of variables** get the group buttons (below).
- Panels go from the list to the selected item: character → bones → selected bone → stance → stats → walk; selected move → selected key → character (animate, gallery and tests).
- The settings panel starts with the search, then the presets.
- Settings are saved in the browser as you change them; **reset settings** in the debug popup (or the juicy preset) brings back the defaults.

### Less at once

- Click a heading to fold its section. Folded ones hide their group buttons until hovered.
- A few tight groups of rows that belong together (a bone's, a move's or a key's effect stack) fold on their own smaller heading inside the section, the same way.
- Only the section you work in starts open; each one is remembered per mode in the tab's [layout](#layouts).
- Groups show their main variables and keep the rest behind a **more** button (moves: power, knock, launch, stun, damage; bones: len, thick, hurt, lag, stretch; settings: a few per group). A search shows every match, folded or not.
- The character is one button with its drawing, which opens the grid of characters.
- The help line under the view and the frame meter's colour legend show for a few seconds on the first visit to a mode, then only with **hints** (? top right).
- Secondary tools are icon-only buttons with tooltips (transport, panel / keys / hints, the show toggles). Option buttons carry icons too (views, sorts, heights, limbs, targets, presets…).
- Grid's ready-made comparisons sit in one **tests** menu; the input table shows its pads with the full table behind **details**.

### Variable groups

Every group of variables (settings, the selected bone, the move, the selected key) has buttons for all of them at once:

| Button | Does |
|---|---|
| dice | randomize |
| reset | back to defaults (the built-in values) |
| ▲ / ▼ | empower / diminish |
| flask | experiment with them in a grid of cells (settings and bones) |

- These cell experiments (breed, attacks, body) give each cell a distinct value of every varied variable, spread evenly over the range. **exaggerate** ×2 / ×4 makes the differences stand out.
- Every variable's name is a link (dotted underline, a flask on hover). Click it to experiment with that one variable: a setting sweeps it in the experiment tab; bone properties, stats and walk & idle open nine bodies varying only it.
- Every setting has a hover tooltip; each group's ⓘ explains it and lists its keys.

## Time

- **Pause** shows a large PAUSED sign over the preview.
- **Scrub** (transport, M): move the mouse left / right to set the time in any view. The seeded fights are re-simulated to that moment.
- **Undo** (⌘Z, ⇧⌘Z redo): sliders, presets, group buttons and cell picks, on the same stack as character edits. Clicking a sweep or breed cell also applies its values (Shift+click only focuses).

## Clips

Save what you watch as an animated GIF or a WebM video.

| Control | What it does |
|---|---|
| clip (⇧X in a fight, X in the editors) | saves the last seconds |
| record (⇧E / E) | films until you press it again (at most 20 s), then saves |
| ▾ | format (GIF / WebM), length (3, 5, 10 s), width (320, 480, 720 px), frame rate (15, 30, 50), aspect (the view's, 16:9, 4:3, 1:1, 9:16) and fit (crop or letterbox) |

- It films the part of the view you watch: the fight in play, the cell under the mouse in experiment, gallery, impact and the body experiment, the preview in animate and character, the watched fight in tests.
- Moving the mouse to another cell starts the buffer again. A recording stays on the cell it started on.
- Paused time is left out. Slow motion stays slow.
- A GIF loops by itself and has 255 colours. A WebM is smaller and keeps every colour, but saving it takes as long as the clip.

## Phones and tablets

stick2 runs on a phone or tablet in the browser, nothing to install.

- On a touch screen, an on-screen pad shows whenever a fighter is yours: a stick on the left (eight directions, with a dead zone in the middle) and **P K S G** on the right, plus **J** (jump) in 2.5D, where up moves in depth; in 2D, up on the stick jumps. It presses the same keys the keyboard does, so fights, replays and online matches can't tell the two apart.
- The controller button at the top of the stage turns the pad off or back on; the choice is saved. On a screen with a mouse, `touchPad(true)` in the console turns it on.
- A finger on the stage acts as the mouse.
- Under 760 px wide, the stage sits above the side panel and the toolbars scroll sideways. A short landscape screen keeps the side panel beside the stage, narrower. Popups fit the screen, and buttons and fields get bigger under a finger.

<img src="img/phone.png" alt="The play tab on a phone, with the touch pad" width="260">

## Gamepads

A standard-mapping gamepad (Xbox, PlayStation, most USB and Bluetooth pads) plays P1 as soon as it's connected: D-pad or left stick moves, A punch, B kick, X special, Y hop, LB / RB guard, LT rewinds, Start pauses. It feeds the same inputs as the keyboard, so replays, macros and online matches can't tell them apart.

- **Rebind:** the :stadia_controller: button in the menu bar (or **gamepad** in ⌘K) opens the keys panel at its *gamepad* section: pick any key action for each button (fight inputs, pause, restart, rewind, modes, views…) and set the stick dead zone. Saved in this browser; *reset pad* restores the defaults.
- **Menus:** outside a fight, or while a popup is open, the D-pad / stick moves the focus through the buttons, A presses the focused one and B acts as Esc. These three stay fixed whatever you bind, so a rebind can't lock you out.
- An embed takes the pad only with `gamepad` in its `input` option.

## Sound

Whooshes, hits, thuds and blocks, synthesized live with WebAudio (no sound files) and panned by where they happen.

- Hits are layered: the contact slap always, with a low thud under it that grows with the hit's power (from power 1, full at 2).
- A strike whose keys have no sound of their own whooshes softly as its first active key lands.
- At most 8 sounds play at once, so long combos don't clip.
- Only in the live fight and the animate preview; rewinds and replays stay silent.
- The sound toggle in the top bar mutes them.

## Effects

The effects button in the top bar (or ⌘K **effects: full / reduced / off**) sets how much the screen moves and flashes.

- **full**: every effect the settings ask for.
- **reduced**: screen shake, zoom punch and hit jitter at 30%; no speed lines, impact frames or KO vignette.
- **off**: none of those, and no white hit flash.
- Starts on **reduced** when the system asks for reduced motion. It is your own preference: it only changes what you see, never the fight, replays or online matches.

## Factory reset

⌘K **factory reset**, or the debug popup. It asks, then deletes everything stick2 keeps in the browser (edited and custom characters, settings, scenarios, keys and macros, layout and hints) and reloads as on a first visit.

Export **everything** first to keep your work.
