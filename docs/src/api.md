# API

Everything the package exports. [xJet](https://remotex-labs.github.io/xJet/) uses `CoverageService` for a run with
coverage; the other exports are for tools that build and run code on their own.

```ts
import {
    CoverageService, CollectorService, ProbeService, probePlugin, COVERAGE_GLOBAL
} from '@remotex-labs/xjet-coverage';

// Each report format, for a collector of your own
import {
    textReport, textSummaryReport, jsonReport, jsonSummaryReport, lcovReport,
    cloverReport, coberturaReport, teamcityReport, htmlReport, checkThresholds
} from '@remotex-labs/xjet-coverage';

// The rules that decide what counts, for an instrumenter of your own
import { isSkipped, isCounted, functionName } from '@remotex-labs/xjet-coverage';
```

## CoverageService

The coverage of one run: it instruments the sources, collects the counts, and writes the reports.

```ts
const coverage = new CoverageService({ include: [ 'src/**' ], reporters: [ 'text', 'lcov' ] }, process.cwd());
```

| Member | Description |
| --- | --- |
| `new CoverageService(options?, cwd?)` | The [options](#options), each optional, and the project folder they are relative to, `process.cwd()` by default. |
| `collector` | The [`CollectorService`](#collectorservice) that holds the counts of the run. |
| `plugin()` | The esbuild plugin that adds counters to the covered files. See [`probePlugin`](#probeplugin). |
| `write(print)` | Writes the reports, printed ones such as `text` to `print`, and returns a message for every threshold not met. |
| `render(reporter, options?)` | Returns one report as a string, without printing or writing anything: JSON, LCOV, XML, or text. See [Reports](reports#render-one-report-as-a-string). |
| `addUntested()` | With `all`, adds the files that `include` matches but no test loaded, at 0%. `write` and `render` call it first. |

A new run, such as a watch rerun, either creates a new service or calls `collector.reset()`.

## CollectorService

Merges the counts of every suite onto the source files.

| Member | Description |
| --- | --- |
| `new CollectorService(options?, cwd?)` | `options` takes `include` and `exclude`, relative to `cwd`, `process.cwd()` by default. |
| `cwd` | The project folder that every path is relative to. |
| `add(counts)` | Adds the counts one suite sent back, `globalThis[COVERAGE_GLOBAL]` of the engine that ran it. Skips files left out or outside `cwd`. |
| `included(path)` | Whether a path, relative to `cwd` and with `/` separators, is covered. |
| `files` | The coverage of each file, by absolute path: its project `path`, and its `lines`, `functions`, and `branches`, each with a count. |
| `metrics(file?)` | The covered and total `lines`, `statements`, `functions`, and `branches` of one file, or of every file together. |
| `reset()` | Drops everything collected. |

The metrics of a file are cached until it takes new counts, so treat them as read-only.
The metrics of the whole run are a new object on every call.

## probePlugin

```ts
probePlugin(included: (path: string) => boolean, cwd?: string): Plugin
```

An esbuild plugin that runs [`ProbeService`](#probeservice) on every `.ts`, `.tsx`, `.js`, and `.jsx` file, including
`.cjs`, `.mjs`, `.cts`, and `.mts`, that `included` accepts. It never touches `.d.ts` files or files outside `cwd`.
esbuild is a peer dependency: the plugin uses its types only.

::: info 🌳 Tree shaking
Tree shaking does not change the report. The positions of the counters come from the source before bundling,
so a function that the bundler drops is still reported, as uncovered. A file that nothing imports is not reported at all.
:::

## ProbeService

```ts
new ProbeService(code: string, file: string).instrument(): string
```

Adds the counters to one source file and returns the new code, with an inline source map back to the original.
`file` is the absolute path, the key of the file's counts. Code that does not parse is returned as it is, so the
bundler reports the error. A file with nothing to count, such as one with only types, is returned as it is too.
After `instrument()`, `meta` holds the position of every counter.
When the file already links a source map, the new map points through it to the original sources.
See [How It Works](how-it-works) for what is added.

## Node checks

The rules that `ProbeService` applies to each node of the oxc ESTree, for a tool that walks the same tree:

| Function | Returns |
| --- | --- |
| `isSkipped(node)` | `true` for code that never runs: types, interfaces, enums, namespaces, and `declare`, with everything inside them. |
| `isCounted(node)` | `true` for a statement that counts, as Istanbul counts them. Imports, re-exports, declarations, and directives do not. |
| `functionName(node, parent?)` | The name of a function: its own, its variable's, or its member's, `constructor`, or `(anonymous)`. |

```ts
import { parseSync } from 'oxc-parser';
import { isCounted } from '@remotex-labs/xjet-coverage';

const { program } = parseSync('a.ts', 'import a from "a";\nexport const b = 1;');
program.body.map(isCounted); // [ false, true ]
```

## File search

The search behind `all`, for a tool that lists the covered files on its own:

| Function | Returns |
| --- | --- |
| `sourceFiles(cwd, include, included)` | The absolute paths of the scripts under the folders that `include` names, that `included` accepts, without `.d.ts` files. |
| `patternBase(pattern)` | The folder that a pattern can match in: `'src'` for `'src/**'`, and `''` for a regular expression. |

```ts
sourceFiles(coverage.collector.cwd, [ 'src/**' ], coverage.collector.included);
// [ '/project/src/main.ts', '/project/src/math.ts' ]
```

## Report producers

Each format is an exported function that takes a [`CollectorService`](#collectorservice) and returns the report:
`textReport`, `textSummaryReport`, `jsonReport`, `jsonSummaryReport`, `lcovReport`, `cloverReport`, `coberturaReport`,
and `teamcityReport`. `htmlReport` writes its pages to a folder instead, and `checkThresholds` returns the threshold failures.

```ts
import { jsonSummaryReport } from '@remotex-labs/xjet-coverage';

jsonSummaryReport(coverage.collector); // '{"total":{"lines":{"total":5,"covered":4,...'
```

[Producer functions](reports#producer-functions) lists each signature.

## Options

| Option | Default | Description |
| --- | --- | --- |
| `include` | `[ '**' ]` | Source files to cover, as globs or regular expressions relative to `cwd`. |
| `exclude` | specs and `node_modules` | Source files to leave out. |
| `reporters` | `[ 'clover', 'json', 'lcov', 'text' ]` | The reporters, by name or as `[ name, options ]`. |
| `directory` | `'coverage'` | The folder that receives the report files. |
| `thresholds` | none | The minimums that fail the run. |
| `all` | `false` | Also report the files that `include` matches but no test loaded, at 0%. |

The reporters, their options, and the thresholds are the ones of
[xJet's coverage settings](https://remotex-labs.github.io/xJet/configuration/coverage#reports).

## Constants

| Name | Value | Description |
| --- | --- | --- |
| `COVERAGE_GLOBAL` | `'__xJetCoverage'` | The global that the instrumented code writes its counts to. |

## Types

| Type | Description |
| --- | --- |
| `CoverageOptionsInterface` | The [options](#options). |
| `CoverageReporterType`, `CoverageReporterEntryType`, `CoverageReporterOptionsInterface` | A reporter, by name or with its options. |
| `ThresholdInterface`, `ThresholdsType` | The minimums of one threshold, and the thresholds of a run. |
| `ProbeCountsInterface`, `ProbeMetaInterface` | The counts of one file, and where each counter sits. |
| `NodeType` | A node of the oxc ESTree, as the [node checks](#node-checks) read it. |
| `FileCoverageInterface`, `MetricsInterface`, `MetricInterface` | The collected coverage of a file, and its metrics. |
| `TextReportOptionsInterface`, `TextSummaryOptionsInterface`, `HtmlReportOptionsInterface` | The options of the report functions. |
| `IstanbulFileCoverageInterface` and the other `Istanbul*` types | The entries of `jsonReport`, for code that reads `coverage-final.json`. |

## See also

- [Getting Started](guide)
- [How It Works](how-it-works)
