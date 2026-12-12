# How It Works

Coverage comes from instrumentation: before bundling, small counters are added to your source. The code counts itself
while it runs, and each suite hands its counts back when it ends. Nothing depends on Node.js, so it works the same in a
local worker and on any remote JavaScript engine.

```text
host build              any engine (worker or runner)             host
──────────              ─────────────────────────────             ────
parse the source (oxc)  run the bundle, counters go up            merge the counts per file
insert the counters ──► the last event carries               ──►  lines, functions, branches
+ a position table      globalThis.__xJetCoverage                 then the reports and thresholds
+ an inline source map
```

## 1. Build: add the counters

The [esbuild plugin](api#coverageplugin) runs on every `.ts`, `.tsx`, `.js`, and `.jsx` file that coverage includes,
never on `.d.ts` files or files outside the project. For each one it:

1. parses the file with [oxc](https://oxc.rs/docs/guide/usage/parser), a native parser,
2. inserts the counters as plain text around whole statements and expressions,
3. appends a small helper, and an inline source map back to the original.

Your code:

```ts
export const sign = (n: number) => n < 0 ? -1 : 1;
```

What esbuild bundles, simplified:

```ts
__xJetCov().statements[0]++;export const sign = (n: number) =>
    (__xJetCov().functions[0]++, n < 0 ? (__xJetCov().branches[0]++, -1) : (__xJetCov().branches[1]++, 1));

__xJetCov();
function __xJetCov() { return __xJetCov.counts || (__xJetCov.counts =
    (globalThis.__xJetCoverage || (globalThis.__xJetCoverage = {}))["/project/src/sign.ts"] = {
        meta: { "statements": [[1,1]], "functions": [["sign",1,21]], "branches": [[1,44],[1,49]] },
        statements: Array(1).fill(0), functions: Array(1).fill(0), branches: Array(2).fill(0)
    }); }
//# sourceMappingURL=data:application/json;base64,...
```

- `statements`, `functions`, and `branches` count the statements, the functions, and the branch arms.
- `meta` holds where each counter sits, `[ line, column ]` or `[ name, line, column ]`, recorded at build time.
  Index `i` of a count array and index `i` of its position list always describe the same counter.
- `__xJetCov` is a function declaration, so it is hoisted and works even in code that runs before its line.
- The `__xJetCov()` call after the code registers the file as soon as it loads, so a file whose functions never run
  is still reported, as uncovered.

| Code | Counter |
| --- | --- |
| Each statement in a block | `__xJetCov().statements[i]++;` before it |
| A function or method body | `functions[i]++` at its start; `() => expr` becomes `() => (functions[i]++, expr)` |
| `if` / `else` | each arm; a missing `else` gets `else { branches[i]++; }` after the `if` |
| `a ? b : c`, `&&`, `\|\|`, `??` | each side wrapped as `(branches[i]++, side)` |
| `switch` | the start of each `case` |
| A loop body without braces | wrapped in `{ … }` with a statement counter |

Types, interfaces, enums, `declare`, imports and re-exports, and directives such as `'use strict'` are left alone.

::: info 🗺️ Exact error locations
The counters never add a line break, so every line stays where it was. The inline source map moves every token back to
its original column, and esbuild folds it into the map of the bundle, so stack traces and code frames point at your code
with coverage on. The map is encoded with [xMap](https://remotex-labs.github.io/xMap/).

A file that already links a source map, such as JavaScript compiled from TypeScript, keeps the link to its sources:
the new map reads the old one, inline or in a `.map` file beside it, and points straight at the original code.
:::

## 2. Run: counting happens anywhere

The bundle runs as usual. Every counter that is reached goes up, on `globalThis.__xJetCoverage`.
When the suite ends, the [xJet](https://remotex-labs.github.io/xJet/) runtime sends that object back with its last event:
through `postMessage` from a local worker, or as JSON through the `dispatch` of a remote runner. It holds only numbers and
positions, so any engine can send it. The runtime also resets it before each suite, so a reused realm does not carry
counts over.

## 3. Collect and report: on the host

The [collector](api#collectorservice) checks each file against `include` and `exclude` again, then merges:

- **Lines**: a line counts as often as the most-run statement that starts on it, as in Istanbul.
  `statements` reports the same numbers as `lines`.
- **Functions** and **branches**: each counter is one entry, with its name, line, column, and count.

The same file loaded by several suites, or run on several runners, adds up. Then the
[reports](https://remotex-labs.github.io/xJet/configuration/coverage#reports) are written and the
[thresholds](https://remotex-labs.github.io/xJet/configuration/coverage#thresholds) checked.

## How untested code shows up

Every counter exists before any test runs, at `0`. The position table lists every statement, function, and branch arm
of the file, whether it runs or not, and a run only adds to the counters it reaches. Whatever is still `0` at the end
was never tested.

```ts
export function abs(n: number) {
    if (n < 0) return -n;
    return n;
}
```

It is built into:

```ts
export function abs(n: number) {__xJetCov().functions[0]++;
    __xJetCov().statements[0]++;if (n < 0) { __xJetCov().branches[0]++;__xJetCov().statements[2]++; return -n; }
    else { __xJetCov().branches[1]++; }
    __xJetCov().statements[1]++;return n;
}
```

With one test that calls `abs(5)`:

| Counter | Position | Count | Meaning |
| --- | --- | --- | --- |
| `functions[0]` | `abs` 1:8 | 1 | the function was called |
| `statements[0]` | 2:5 | 1 | the `if` ran |
| `statements[1]` | 3:5 | 1 | `return n` ran |
| `statements[2]` | 2:16 | **0** | `return -n` never ran |
| `branches[0]` | 2:16 | **0** | the `if` was never true |
| `branches[1]` | 2:5 | 1 | the `if` was false, counted by the added `else` |

Line 2 counts as covered, since its `if` ran, but `branches[0]` shows that its `then` arm never did.

## See also

- [Getting Started](guide)
- [API](api)
- [xJet coverage settings](https://remotex-labs.github.io/xJet/configuration/coverage)
