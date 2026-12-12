# xJet-coverage

[![Documentation](https://img.shields.io/badge/Documentation-orange?logo=typescript&logoColor=f5f5f5)](https://remotex-labs.github.io/xJet-coverage/)
[![npm version](https://img.shields.io/npm/v/@remotex-labs/xjet-coverage.svg)](https://www.npmjs.com/package/@remotex-labs/xjet-coverage)
[![downloads](https://img.shields.io/npm/dm/@remotex-labs/xjet-coverage?label=npm%20downloads)](https://www.npmjs.com/package/@remotex-labs/xjet-coverage)
[![License: MPL 2.0](https://img.shields.io/badge/License-MPL_2.0-brightgreen.svg)](https://opensource.org/licenses/MPL-2.0)
[![Test CI](https://github.com/remotex-labs/xJet-coverage/actions/workflows/ci.yml/badge.svg)](https://github.com/remotex-labs/xJet-coverage/actions/workflows/ci.yml)
[![Discord](https://img.shields.io/discord/1364348850696884234?logo=Discord&label=Discord)](https://discord.gg/BnEUkXJC)
[![Ask DeepWiki](https://img.shields.io/badge/Ask-DeepWiki-blue)](https://deepwiki.com/remotex-labs/xJet-coverage)

Code coverage for [xJet](https://remotex-labs.github.io/xJet/) that runs wherever your tests run.

xJet-coverage builds small counters into your source as the specs are bundled, so the code counts its own statements,
functions, and branches in a local worker, a browser, or on a remote runner. The table, the reporters, the settings, and
the thresholds follow Jest, so a Jest setup carries over.

## Key Features

- **Any engine**: the counters are plain JavaScript on `globalThis`, with no inspector, no V8, and nothing to install on a runner.
- **Fast native parser**: sources are parsed with [oxc](https://oxc.rs/docs/guide/usage/parser), and lines never move, so
  error locations stay exact with coverage on.
- **Jest's reports**: `text`, `lcov` with its HTML report, `json`, `clover`, `cobertura`, `teamcity`, and more.
- **Thresholds**: global, per folder, per file, and per glob, as percentages or uncovered counts.
- **Reports in memory**: `render('json-summary')`, `render('cobertura')`, or any other format as a string, to send anywhere.
- **Optional**: install it only in projects that collect coverage; the rest never download its native binary.

## Installation

```bash
npm install -D @remotex-labs/xjet-coverage
```

## Usage

With [xJet](https://remotex-labs.github.io/xJet/) 2.0 or later:

```bash
npx xjet --coverage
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

The settings live in the xJet config file; see [Coverage](https://remotex-labs.github.io/xJet/configuration/coverage).
Without xJet, any tool that bundles with esbuild can use the plugin, the collector, and the reporters directly; see
[Getting Started](https://remotex-labs.github.io/xJet-coverage/guide#use-it-without-xjet).

## Documentation

Full guides and the API reference live at **[remotex-labs.github.io/xJet-coverage](https://remotex-labs.github.io/xJet-coverage/)**:

- [Getting Started](https://remotex-labs.github.io/xJet-coverage/guide)
- [Release Notes](https://remotex-labs.github.io/xJet-coverage/release)
- [Without xJet](https://remotex-labs.github.io/xJet-coverage/standalone)
- [Reports and Thresholds](https://remotex-labs.github.io/xJet-coverage/reports)
- [How It Works](https://remotex-labs.github.io/xJet-coverage/how-it-works)
- [API](https://remotex-labs.github.io/xJet-coverage/api)

## Contributing

Contributions are welcome!\
Please see our [Contributing Guide](CONTRIBUTING.md) for details.

## Links

[Documentation](https://remotex-labs.github.io/xJet-coverage/), [GitHub Repository](https://github.com/remotex-labs/xJet-coverage),
[Issue Tracker](https://github.com/remotex-labs/xJet-coverage/issues), [npm Package](https://www.npmjs.com/package/@remotex-labs/xjet-coverage)

## License

This project is licensed under the Mozilla Public License 2.0 - see the [LICENSE](LICENSE) file for details.
