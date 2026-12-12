# Release Notes

What shipped in the `v1.0.x` line of `@remotex-labs/xjet-coverage`.

::: warning 🗄️ Archived version
These are the notes for an archived version. See the [current release notes](/release) for the supported line,
which adds the `all` option to report the files that no test loaded.
:::

## v1.0.0

The first release. Coverage moves out of [xJet](https://remotex-labs.github.io/xJet/) into its own package, so a project
that never collects coverage never downloads its native parser. xJet 2.0 loads it for a run with `--coverage`.

```bash
npm install -D @remotex-labs/xjet-coverage
npx xjet --coverage
```

- **Added**: [`CoverageService`](api#coverageservice) - instruments the sources, collects the counts, and writes the reports
  of one run, with Jest's settings and defaults.
- **Added**: [`ProbeService`](api#probeservice) and [`probePlugin`](api#probeplugin) - counters built into the source with
  [oxc](https://oxc.rs/docs/guide/usage/parser), so coverage works on any engine, workers and remote runners alike.
- **Added**: An inline source map for every instrumented file, so stack traces and code frames keep their exact columns.
  A file that already links a source map, such as JavaScript compiled from TypeScript, points through it to its sources.
- **Added**: [`CollectorService`](api#collectorservice) - merges the counts of every suite into lines, statements, functions,
  and branches, and counts each file once until it takes new counts.
- **Added**: Jest's reporters, `text`, `text-summary`, `text-lcov`, `teamcity`, `json`, `json-summary`, `lcov` with its
  HTML report, `lcovonly`, `html`, `clover`, and `cobertura`, under the file names that Jest uses.
- **Added**: [Thresholds](reports#thresholds) - Jest's `coverageThreshold`, global, per folder, per file, and per glob,
  as percentages or uncovered counts.
- **Added**: [`render`](reports#render-one-report-as-a-string) - one report as a string, such as JSON, LCOV, or Cobertura XML,
  without printing or writing a file, with ANSI colors on the text reports unless `colors` is `false`.
- **Added**: [Producer functions](reports#producer-functions) - `jsonReport`, `lcovReport`, `coberturaReport`, and the others,
  for a collector of your own.
- **Added**: [Node checks](api#node-checks) - `isSkipped`, `isCounted`, and `functionName`, the rules that decide what counts,
  for a tool that walks the same oxc tree.

## See also

- [Getting Started](guide)
- [API](api)
