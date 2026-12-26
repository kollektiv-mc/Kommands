# The home page and the download page

What the web build opens on, and the page the standalone app is downloaded from. Both
were settled in a prototype reviewed in November 2026; this file records what it decided.
Both pages are built in `src/components/home/`, with the hero in `src/lib/hero/` and the
download page's scenes in `src/lib/scenes/`.

The dashboard moved from `/` to `/dashboard` to make room. Which build opens on which
page is in [`distribution.md`](distribution.md#one-install-two-surfaces).

---

## Shared shape

Two pages in the app's own look, so the site shows what the dashboard behind **Open
Dashboard** looks like: square `--bg-surface` blocks 6px apart on `--bg-base`, no borders,
no pattern behind them, and the accent on the one main action of the page. Type is the
suite's: Schibsted Grotesk, and JetBrains Mono for commands.

The header has the mark and name on the left. On the right the home page has GitHub and
**Download** (orange), the download page **Open Dashboard**. The footer links Konnekt and
GitHub, and reads `Not affiliated with Mojang or Microsoft`.

Copy follows `.claude/rules/copy.md`: no eyebrows, no subtitles under buttons, no lines
that explain what the page already shows.

### Motion

- Everything moves on the app's two durations, `--duration-fast` for a small change and
  `--duration-panel` for a move, on one curve that leaves at once and settles late
  (`EASE` in `src/lib/hero/dom.ts`).
- Only `transform` and `opacity` animate. Each state is laid out at its real size first,
  so no box is ever smaller than what is in it and nothing is cut off on the way.
- Things that move together set off together.
- Under reduced motion each animation is its finished state, held.

## The home page

### The hero

There is no visible headline. The page's `h1` is screen-reader only, and the hero is a
command that types itself in large monospace, then turns into its own editor:

1. The command types out in under a second. It is laid out whole first, so nothing
   already typed moves.
2. All its arguments move into their editor tiles at once: each tile's ground grows out
   of the text it stands for, the text slides to its place, and the label, control and
   chips fade in. Text a tile shows as chips, or that broke over two lines, fades where
   it was typed instead.
3. The finished tiles hold, longer the more of them there are, then fade.

`/execute` then slots in one step and edits another; `//generate` drags its shape. A
command takes three to seven seconds. Its arguments alternate orange and yellow.

The loop plays in rounds, each in a fresh random order, reshuffled on every page load. A
round plays every variation below once and `//generate` once per structure, so
`//generate` comes round about every fourth time. The same command never plays twice in
a row, within a round or across the wrap into the next. Each command uses as many of its
arguments as it can:

| Slot           | Variations                                                                                                                                                                                                                                                                                                                      | Tiles                                                                                                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/give`        | `@p diamond_sword[enchantments={levels:{sharpness:5}}] 1`; `@a[team=blue] bow[enchantments={levels:{power:5,flame:1}},unbreakable={}] 1`; `Snadrochka potion[potion_contents={potion:"minecraft:strong_swiftness"}] 3`; `@p trident[custom_name='"Stormcaller"',enchantments={levels:{loyalty:3,channeling:1}}] 1`              | Recipients (filters as dropdowns), Item stack (a chip per component and **Add component**), Count                                                                                       |
| `/effect`      | `give @a speed 30 1 true`                                                                                                                                                                                                                                                                                                       | Targets, Effect (with its colour swatch), Seconds, Amplifier, Hide particles                                                                                                            |
| `//generate`   | `<block> <expression>`                                                                                                                                                                                                                                                                                                          | Blocks (with a swatch), Expression; a 3D preview beside it, see below                                                                                                                   |
| `/execute`     | `as @a[team=red] at @s if block … unless entity … run effect …`; `as @a[tag=builder] store result score @s height if dimension minecraft:overworld run data get entity @s Pos[1]`; `as @a[gamemode=survival] at @s if items entity @s weapon.mainhand torch positioned over motion_blocking_no_leaves run setblock ~ ~ ~ torch` | The steps as a list, one per row; a step slots in above `run`, then the first is edited                                                                                                 |
| Palette Editor | `//replace "stone,andesite %40" 3%cobblestone,2%mossy_cobblestone,1%gravel`; `/brush sphere -h 3%glass,1%tinted_glass 6`; `//set 4%stone_bricks,2%mossy_stone_bricks,1%cracked_stone_bricks`; `//smooth 4 "##dirt !podzol"`                                                                                                     | Command (the editor's own switch), Blocks to touch (include, exclude and chance chips, **Add rule**), Place (a chip per block and its chance, **Add block**), and the command's numbers |
| `/data`        | `merge entity @n[type=zombie] {NoAI:1b,Silent:1b}`; `modify block ~ ~-1 ~ Items append value {Slot:4b,id:"minecraft:diamond",count:3}`; `modify storage kommands:shop stock append from entity crocodealer420 SelectedItem`                                                                                                     | Target type, Target or Position, Path, Mode, Source, and an NBT value as a dropdown per tag with **Add tag**                                                                            |
| `/playsound`   | `block.note_block.bell master @a ~ ~ ~ 1 2 0.5`                                                                                                                                                                                                                                                                                 | Sound, Source, Targets, Position, Volume, Pitch, Min volume                                                                                                                             |
| `/particle`    | `flame ~ ~1 ~ 0.3 0.5 0.3 0.02 40 force @a`                                                                                                                                                                                                                                                                                     | Particle, Position, Delta, Speed, Count, Mode, Viewers                                                                                                                                  |

The Palette Editor lines are what its own serializers write for WorldEdit 7.3.6, and
`src/data/home/hero.test.ts` holds them to that. `//set` takes no mask.

`/data`'s NBT as a list of tags with a dropdown each, and a selector's filters as
dropdowns under its field, are not in the editor today. The hero shows them as the editor
should have them.

**`//generate`** plays six structures, built up or cut away: a cherry pagoda
whose tiers multiply, a colosseum whose arena is cut from an arched drum, the heart, a
keep with turrets and battlements whose gate is cut, a double helix that winds tighter,
and a bridge between two towers whose arch is cut. A cursor drags the shape's gizmo in a
voxel preview and the expression updates with each drag; long expressions fold to `…`
but the dragged numbers stay visible. Every variant names a block. Shapes are solid: the
hero uses no flags. Each expression is compiled by the editor's own WorldEdit expression
port in the tests and must build exactly the voxels the preview draws.

Below the hero: **Open Dashboard** (grey) and one line,
`Command generator for Minecraft 1.21.1 and 1.21.4, and WorldEdit`.

### Below the hero

- **Commands**: every command in the editor, from the generated index, each a link into
  its editor.
- **Desktop app**: one sentence and **Download for Windows, macOS or Linux** (grey).

## The download page

One viewport tall. On the left, `Download`, `Snapshot of version 0.1.0` and the download
tiles; on the right, scenes. The footer sits below the fold.

**Downloads.** Windows (orange), macOS, and Linux, which opens in place:
the tile cross-fades into _Linux RPM_ and _Linux binary_ slides out from under it while
the list grows. Labels only, no file names. Every tile points at the snapshot release, the only one published so far.

**Scenes.** Kommands and Konnekt as they look today, light or dark as the page is, without
a frame around the stage. A scene's windows open as it starts and close before the next.
Two scenes alternate, each cycling its variants:

- **Konnekt**: a saved command is linked in Kommands, Konnekt comes forward with it on
  its Commands tile or in its Scheduler, and it is run there; the console answers.
- **Saved commands**: a command is saved, its tile flips into the dashboard, and it is
  browsed, dragged into a group and tagged.

A tab per scene sits under the stage with a progress bar. A scene takes seven to nine
seconds. Game text in the scenes is the 1.21.1 `en_us.json` wording, and mockup player
names are Snadrochka, crocodealer420, frogipogi and ceramichello.

## Open

- **macOS.** Unsigned until there is a paid Developer ID
  ([#159](https://github.com/kollektiv-mc/Kommands/issues/159)); the tile links the DMG the
  release workflows build once that lands.
- **The hosted app's URL**, which **Open Dashboard** on a separately hosted page would need.
- **Konnekt's Scheduler** has no way today to pick a command linked from Kommands; the
  Konnekt scene shows one.
