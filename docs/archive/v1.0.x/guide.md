# Getting Started

xJet-coverage adds code coverage to [xJet](https://remotex-labs.github.io/xJet/). It builds counters into your source as
the specs are bundled, so the code counts its own statements, functions, and branches wherever it runs: in a local worker,
in a browser, or on a remote runner. The table, the reporters, the settings, and the thresholds follow Jest.

## Install

Install it next to xJet, as a dev dependency:

::: code-group

```bash [npm]
npm install -D @remotex-labs/xjet-coverage
```

```bash [pnpm]
pnpm add -D @remotex-labs/xjet-coverage
```

:::

It needs Node.js 22 or later. The parser is native, so the package manager downloads one binary for your platform.

## Use it with xJet

Coverage needs xJet 2.0 or later. Run xJet with `--coverage`, or turn coverage on in the config file:

```bash
npx xjet --coverage
```

```ts
// xJet/config.xjet.ts
import type { xJetConfig } from '@remotex-labs/xjet';

export default {
    coverage: {
        include: [ 'src/**' ],
        reporters: [ 'text', 'lcov' ],
        thresholds: { global: { lines: 90 } }
    }
} satisfies xJetConfig;
```

```text
---------------------|---------|----------|---------|---------|-------------------
File                 | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
---------------------|---------|----------|---------|---------|-------------------
All files            |    95.1 |    86.25 |   91.42 |    95.1 |
 src/services        |   96.19 |       86 |   95.23 |   96.19 |
  ast.service.ts     |     100 |    88.88 |     100 |     100 |
---------------------|---------|----------|---------|---------|-------------------
```

xJet loads the package only for a run with coverage. Without it, a run with `--coverage` stops with the command that
installs it, and every other run works as before.

::: info ⚙️ Settings
Every option, its Jest name, the reporters and their files, and the thresholds are described in
[Coverage](https://remotex-labs.github.io/xJet/configuration/coverage) of the xJet docs.
:::

## Remote runners

Nothing extra is needed. The counters are part of the suite script, so a
[remote runner](https://remotex-labs.github.io/xJet/configuration/runners) runs them like any other code, and each suite
sends its counts back with its last event. A suite that runs on several runners counts once per runner.

## Use it without xJet

The package also works with any tool that bundles code and runs it, in the same process, a worker, a browser,
or on a remote engine. The shortest form, with esbuild:

```ts
import { build } from 'esbuild';
import { CoverageService, COVERAGE_GLOBAL } from '@remotex-labs/xjet-coverage';

const coverage = new CoverageService({ include: [ 'src/**' ], reporters: [ 'text-summary' ] });
await build({ entryPoints: [ 'src/main.ts' ], bundle: true, outfile: 'out/main.js', plugins: [ coverage.plugin() ] });

await import('./out/main.js');
coverage.collector.add(globalThis[COVERAGE_GLOBAL]);

const failures = coverage.write(text => process.stdout.write(text));
```

[Without xJet](standalone) walks through each setup, Vite included,
and [Reports and Thresholds](reports) lists every setting.

## See also

- [Without xJet](standalone)
- [How It Works](how-it-works)
- [API](api)
- [xJet coverage settings](https://remotex-labs.github.io/xJet/configuration/coverage)
