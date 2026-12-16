# mixed_factory

Sheetgen: a spreadsheet template generator. It writes a template (budget,
invoice, timesheet, inventory) as CSV or XLSX with its formulas in place, from
the command line or a web page. Plain JavaScript (ES modules) on Bun, with no
dependencies.

## Setup

Bun 1.3.0 or newer. A fresh checkout needs no dependency install or build step.

## Run

- CLI: `./bin/sheetgen.js list`, then
  `./bin/sheetgen.js <template> [--rows N] [--format csv|xlsx] [--out FILE]`.
  You can also run it with `bun bin/sheetgen.js`. CSV is the default. Without
  `--out`, CSV goes to stdout and XLSX can go to a pipe or redirected file.
  For XLSX on a terminal, use `--out FILE`, e.g.
  `./bin/sheetgen.js budget --format xlsx --out budget.xlsx`.
- Dev server: `bun run dev`, then open `http://localhost:3000`. Override the
  port with `PORT=<port> bun run dev`. Choose CSV (the default) or XLSX in
  **Format**, then click **Download**. Reload the page to see changes to static
  files.
- The page's **Theme** control defaults to **System** (follows your device
  theme). Your choice is saved in this browser and restored on reload.

## Layout

- `src/templates.js`: the templates, as plain data. Its header comment
  documents the format.
- `src/generate.js`: template + row count → rows of cells.
- `src/csv.js` and `src/xlsx.js`: shared writers for CSV and XLSX.
- `bin/sheetgen.js`: the CLI.
- `server.js`: the dev server. It serves `web/` at `/` and `src/` at `/src/`.
- `web/`: the page. It imports the modules in `src/` directly, so the CLI and
  the page generate the same sheets. Use only browser-compatible APIs in `src/`.
- `test/`: `bun:test` tests, one `<area>.test.js` per area.

## Validation

- `bun run lint`: parses every `.js` file under `bin/`, `src/`, `test/`, and
  `web/`, plus `server.js`, without executing them. Add a new top-level source
  folder to `bin/lint.js`.
- `bun run test`: runs the tests in `test/`.

The factory gate (`factory/checks.sh`) uses npm to dispatch the same Bun scripts.
Only the gate needs Node and npm.

## Software factory

`/factory run` (in omp, started from the repo root) builds every open GitHub
issue labeled `factory` through intake → spec → build → gate → review →
approve, one PR per issue. The omp session is the orchestrator (`default` role
in `.omp/config.yml`, Fable 5.2); it spawns the agents in `.omp/agents/` as omp
subagents (`factory` role, GPT-6.2 Sol). State is in
`factory/jobs/` (gitignored); `factory/bin/job` is its only writer. Checks:
`factory/checks.sh`. Dashboard: `cd factory && python3 -m http.server`, then
open http://localhost:8000/dashboard.html.

Each job works in its own git worktree, a full checkout of the repo at
`.worktrees/<job-id>` (gitignored). A tool run from the repo root that doesn't
read `.gitignore` sees those copies too; exclude `.worktrees/` in its config.
