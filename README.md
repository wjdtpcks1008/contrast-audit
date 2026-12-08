# Contrast Audit

Check text and background color pairs from a design palette before implementing a UI. Keep the checks alongside your design tokens so the same pairs can be reviewed locally or in CI.

## Run it

Requires Node.js 20 or newer. There are no external dependencies.

```sh
node contrast-audit.mjs example.json
node contrast-audit.mjs example.json --level AAA --format json
```

The example intentionally includes a failing muted label. Copy it to define your own palette in `colors`. Each object in `pairs` has a unique `name`, a `foreground` and a `background` that refer to the palette, and an optional `size` of `normal` or `large`. Omitted sizes default to `normal`. Large text is at least 18 pt, or at least 14 pt when bold.

The checker uses opaque sRGB hex colors (`#RGB` or `#RRGGBB`) and compares the unrounded ratio with the [WCAG 2.2 text contrast thresholds](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). For translucent layers, enter their final composited colors. Test text on gradients and images in the rendered interface, where the background can vary across the text. A passing palette check covers only the pairs in your configuration.

| Exit code | Meaning |
| --- | --- |
| 0 | All pairs pass |
| 1 | At least one pair fails |
| 2 | Invalid input or configuration |

## Contribute

For a bug report, include a minimal JSON file, the command you ran, and the expected ratio or status. For feature requests, describe the palette format or design workflow you want to support.

## License

MIT. See [LICENSE](LICENSE).
