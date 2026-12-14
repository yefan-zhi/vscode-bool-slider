# Changelog

## 0.3.1
- Typst back to `value` mode (arguments such as `copyright: true` are switches again); `value` no longer matches after `name[` (Typst content blocks).

## 0.3.0
- New `definition` mode: only variable definitions (`#let x = true`, `const x = false;`, `X = True`).
- Per-language mode (`boolSlider.languageMatch`); Typst uses `definition` by default.

## 0.2.3
- Off switch is red; default height 1 em.

## 0.2.2
- Fix: the switch was drawn at the SVG's own size (48x26 px) whatever the width/height settings; it is now sized from the editor font size.

## 0.2.1
- Smaller switch by default (3 characters wide, 0.8 em high); height setting added.

## 0.2.0
- Word pairs are configurable; management page (Bool Slider: Manage Word Pairs).
- Works in every language; `value` / `anywhere` matching; comments skipped.

## 0.1.0
- First version: Typst `#let x = true/false` shown as a switch.
