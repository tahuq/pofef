# pofef

pofef checks CSS stylesheets for invalid colour values; this checker is one TypeScript file with no dependencies.

Reports hex colours with the wrong length or non-hex digits, and rgb() channels outside 0-255.

## Install

```sh
git clone https://github.com/tahuq/pofef
cd pofef
```

It needs Node.js 22.18 or newer, which runs TypeScript directly; the whole tool is `index.ts`.

## Usage

```sh
node index.ts sample.css
```

Pass several files at once, or `-` to read standard input. From your own code:

```ts
import { readFileSync } from "node:fs";
import { check } from "./index.ts";

for (const f of check(readFileSync("sample.css", "utf8"))) console.log(f.line, f.message);
```

## What it checks

- A hex colour that is not 3, 4, 6 or 8 hex digits, such as `#12345` or `#ggg`.
- An `rgb()` or `rgba()` channel above 255.
- Only declaration values are read, so `#id` selectors are not mistaken for colours.

## Options

| Option | Effect |
|---|---|
| `--json` | print one JSON object per finding |
| `--quiet` | print nothing; only set the exit status |
| `--max N` | stop after N findings |

## Example

Running it on the `sample.css` file in this repository prints:

```text
sample.css:2: #12345 is not a valid hex colour
sample.css:3: rgb(300, 20, 20) has a channel above 255
sample.css:4: #ggg is not a valid hex colour
```

## Exit status

`0` when nothing is found, `1` when there are findings, `2` when a file cannot be read.

## Use in CI

Run `node index.ts <files>` as a build step. The job fails when pofef finds invalid colour values in your CSS stylesheets, and the log shows each file and line. Add `--json` if another tool reads the output.

## Design

- Findings are sorted by line, so two runs over the same input print the same report.
- Findings go to standard output and errors to standard error.
- No network access, no configuration file and no dependencies; flags only.

## FAQ

**Does it change my files?**
No. pofef only reads its input and never writes to it.

**Can it check many files at once?**
Yes. Pass them all on the command line; the exit status covers the whole run.

## Background

Browsers drop a whole declaration when its value is invalid, so the colour silently falls back. Four- and eight-digit hex colours carry an alpha channel. rgb() channels are clamped to 0-255 by browsers, which hides typos. Selectors such as #header use the same # sign as hex colours.

## Limitations

It does not check named colours or the newer color() function.

## License

MIT. See [LICENSE](LICENSE).
