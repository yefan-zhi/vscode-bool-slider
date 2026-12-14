# Bool Slider

Shows `true` / `false` in your code as an iPhone-style switch (green = on, red = off). Click the switch to flip the value in the file.

- Default word pairs: `false`/`true` and `False`/`True` (Python). Add your own, e.g. `off`/`on`, `no`/`yes`, `0`/`1`.
- By default only values are switched: a word after `=`, `:`, `(`, `,` or `[`, such as `x = true`, `"debug": false`, `f(True)`.
- A word right after `name[` is text, not a value (a Typst content block such as `#smallcaps[True]`), and stays plain.
- Words in comments are left alone.
- The word stays in the file; only how it is shown changes.

## Use

- **Click a switch** to flip it. The cursor then moves to the end of the line.
- **Bool Slider: Manage Word Pairs** (Command Palette) opens a page to edit the word pairs, languages, switch width and more.
- **Bool Slider: Show/Hide Switches** shows the plain words again, e.g. to edit them by hand.

## Settings

| Setting | Default | |
|---|---|---|
| `boolSlider.enabled` | `true` | Show switches |
| `boolSlider.pairs` | `false/true`, `False/True` | Word pairs (`off`, `on`) |
| `boolSlider.match` | `value` | `definition`: only `let x = true` style lines; `value`: after `= : ( , [`; `anywhere`: every whole word |
| `boolSlider.languageMatch` | `{}` | Mode per language id, e.g. `{"typst": "definition"}` |
| `boolSlider.languages` | `["*"]` | Language ids to use; `*` = all |
| `boolSlider.excludeLanguages` | `["markdown", "plaintext"]` | Language ids to skip |
| `boolSlider.width` | `3` | Switch width in characters |
| `boolSlider.height` | `1` | Switch height, × font size |
| `boolSlider.saveOnToggle` | `false` | Save the file after each click |
