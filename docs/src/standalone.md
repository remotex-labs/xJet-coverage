# Without xJet

xJet-coverage works with any tool that bundles code and runs it: your own test runner, a script that drives a browser,
an end-to-end suite, or a device farm. You need a bundler and a place to run the bundle; the package does the rest.

```text
your build                   wherever the code runs                    your process
──────────                   ──────────────────────                    ────────────
the plugin adds counters ──► the code counts itself on         ──►   collector.add(counts)
to the covered files         globalThis.__xJetCoverage               coverage.write(print)
```

1. **Build** with the plugin, so the covered files get their counters.
2. **Run** the bundle anywhere: the same process, a worker, a browser, or a remote engine.
3. **Collect**: read `globalThis.__xJetCoverage` where the code ran, bring it back, and hand it to `collector.add`.
4. **Report**: `write` prints and saves the reports and checks the thresholds.

## Install

::: code-group

```bash [npm]
npm install -D @remotex-labs/xjet-coverage esbuild
```

```bash [pnpm]
pnpm add -D @remotex-labs/xjet-coverage esbuild
```

:::

esbuild is only needed for the ready-made plugin. With another bundler, see [Other bundlers](#other-bundlers).

## In the same process

The shortest setup: build, import the bundle, and read the counters from the same global.

```ts
import { build } from 'esbuild';
import { CoverageService, COVERAGE_GLOBAL } from '@remotex-labs/xjet-coverage';

const coverage = new CoverageService({ include: [ 'src/**' ], reporters: [ 'text', 'lcov' ] });

await build({
    entryPoints: [ 'src/main.ts' ],
    outfile: 'out/main.js',
    bundle: true,
    format: 'esm',
    platform: 'node',
    plugins: [ coverage.plugin() ]
});

await import('./out/main.js');
coverage.collector.add(globalThis[COVERAGE_GLOBAL]);

const failures = coverage.write(text => process.stdout.write(text));
process.exitCode = failures.length ? 1 : 0;
```

```text
----------|---------|----------|---------|---------|-------------------
File      | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
----------|---------|----------|---------|---------|-------------------
All files |      80 |       75 |   66.66 |      80 |
 src      |      80 |       75 |   66.66 |      80 |
  main.ts |     100 |      100 |     100 |     100 |
  math.ts |   66.66 |       75 |      50 |   66.66 | 8
----------|---------|----------|---------|---------|-------------------
```

## In a worker thread

The counters are plain numbers and positions, so they cross `postMessage` as they are.

```ts
// worker.mjs
import { parentPort, workerData } from 'node:worker_threads';

await import(workerData);
parentPort.postMessage(globalThis.__xJetCoverage);
```

```ts
// coverage.mjs
import { build } from 'esbuild';
import { Worker } from 'node:worker_threads';
import { CoverageService } from '@remotex-labs/xjet-coverage';

const coverage = new CoverageService({ include: [ 'src/**' ], reporters: [ 'text-summary' ] });
await build({ entryPoints: [ 'src/main.ts' ], outfile: 'out/main.js', bundle: true, format: 'esm', platform: 'node', plugins: [ coverage.plugin() ] });

const worker = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: new URL('./out/main.js', import.meta.url).href });
const counts = await new Promise((resolve, reject) => worker.once('message', resolve).once('error', reject));

coverage.collector.add(counts);
coverage.write(text => process.stdout.write(text));
```

## In a browser or on a remote engine

Any engine that runs JavaScript works, since the counters need nothing from Node.js.
Build one self-contained script, run it there, and send the counters back as JSON through whatever channel you already
have: a test framework's message, an HTTP request, or a WebSocket.

```ts
import { build } from 'esbuild';
import { CoverageService, COVERAGE_GLOBAL } from '@remotex-labs/xjet-coverage';

const coverage = new CoverageService({ include: [ 'src/**' ], reporters: [ 'text-summary' ] });

const { outputFiles } = await build({
    entryPoints: [ 'src/main.ts' ],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'neutral',
    plugins: [ coverage.plugin() ]
});

// Append the line that sends the counters home, then load the script on the engine
const script = `${ outputFiles[0].text }\nsend(JSON.stringify(globalThis.${ COVERAGE_GLOBAL }));`;
const message = await runOnTheEngine(script); // your transport, returning what send() received

coverage.collector.add(JSON.parse(message));
coverage.write(text => process.stdout.write(text));
```

With a browser automation library, the last step is reading the global from the page,
for example in Playwright: `coverage.collector.add(await page.evaluate(() => globalThis.__xJetCoverage))`.

::: info 🗺️ Error locations
The counters never move a line, and each file carries a source map back to its original columns,
so stack traces from the instrumented bundle still point at your code once the bundle's source map is applied.
See [How It Works](how-it-works#_1-build-add-the-counters).
:::

## Several runs

Each run hands back the counts of the code it loaded. Add them all, and the same file adds up across runs:

```ts
for (const target of [ 'chromium', 'firefox', 'webkit' ]) {
    coverage.collector.add(await runIn(target));
}

coverage.write(text => process.stdout.write(text));
```

The metrics are there before any report is written, for a custom check or a dashboard:

```ts
coverage.collector.metrics();
// {
//     lines: { covered: 4, total: 5 },
//     statements: { covered: 4, total: 5 },
//     functions: { covered: 2, total: 3 },
//     branches: { covered: 3, total: 4 }
// }
```

For a new run in watch mode, create a new `CoverageService`, or call `coverage.collector.reset()`.

::: warning ⚠️ Load the code fresh for each run
Each file keeps a reference to its own counters, so replacing `globalThis.__xJetCoverage` while the code stays loaded
sends later counts nowhere. To measure runs apart, load the bundle into a fresh realm each time:
a new worker, a new page, or a new `vm` context.
To measure them together, keep one realm and read the counters once at the end.
:::

## Other bundlers

`new ProbeService(code, file).instrument()` is the whole transform, so any bundler with a transform hook can use it.
This plugin works with Vite and Rollup:

```ts
import { relative } from 'node:path';
import { ProbeService } from '@remotex-labs/xjet-coverage';

export function coverageVite(coverage) {
    const { cwd } = coverage.collector;

    return {
        name: 'xjet-coverage',
        enforce: 'pre', // instrument the source before TypeScript is stripped
        transform(code, id) {
            const file = id.split('?')[0];
            if (!/\.[cm]?[jt]sx?$/.test(file) || file.endsWith('.d.ts')) return null;

            const path = relative(cwd, file).replaceAll('\\', '/');
            if (path.startsWith('..') || !coverage.collector.included(path)) return null;

            return { code: new ProbeService(code, file).instrument(), map: null };
        }
    };
}
```

```ts
import { build } from 'vite';

const coverage = new CoverageService({ include: [ 'src/**' ] });

await build({
    plugins: [ coverageVite(coverage) ],
    build: { outDir: 'out', lib: { entry: 'src/main.ts', formats: [ 'es' ], fileName: 'main' } }
});
```

Whatever the bundler, keep these:

- **Pass the absolute path** as `file`. It is the key of the file's counters, and the collector reads the project path from it.
- **Ask `collector.included`** with the path relative to the project and with `/` separators,
  so the files you instrument are the files the reports count.
- **Instrument the original source.** The counters carry their positions in it, and its TypeScript stays in place
  for the bundler to strip.

## What gets reported

- Only files that the bundle loaded are reported, unless `all` is set. With `all`, every file that `include` matches
  is reported, and a file that nothing imports is listed at 0%. Set `include` to the source folder with it,
  since only the folders that `include` names are searched.
- Inside a loaded file, every statement, function, and branch is reported, whether it ran or not,
  and tree shaking does not change that: the positions of the counters come from the source, before bundling.
- Files outside the project folder, `.d.ts` files, and anything `exclude` matches are never counted.

## See also

- [Reports and Thresholds](reports)
- [How It Works](how-it-works)
- [API](api)
