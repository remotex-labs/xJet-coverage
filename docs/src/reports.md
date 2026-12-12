# Reports and Thresholds

Once the counts are collected, there are three ways to get a report out of them. Pick the one that matches where the
report has to go:

| You want to | Use | Result |
| --- | --- | --- |
| Print to the console and save the files that CI picks up | [`coverage.write(print)`](#write-every-configured-report) | The configured reports, written, and the threshold failures |
| Get one report as a string, to send or store yourself | [`coverage.render(reporter)`](#render-one-report-as-a-string) | A string: JSON, LCOV, XML, or text |
| Work on a collector of your own, without a `CoverageService` | [The producer functions](#producer-functions) | A string per function |

The formats match Jest's, so any tool that reads Jest or Istanbul coverage reads these.

## Choose a format

| Reporter | Format | Read by |
| --- | --- | --- |
| `text` | The coverage table, with ANSI colors | A terminal |
| `text-summary` | The four totals, with ANSI colors | A terminal or a CI log |
| `json` | `coverage-final.json`, Istanbul's format | WebStorm and the other JetBrains IDEs, and Istanbul tools such as `nyc report` |
| `json-summary` | `coverage-summary.json`: totals and metrics per file | Badges, dashboards, and your own scripts |
| `lcov` | `lcov.info`, and an HTML report in `lcov-report/` | Codecov, Coveralls, SonarQube, and editor coverage plugins |
| `lcovonly` | `lcov.info` only | The same, without the HTML pages |
| `text-lcov` | The LCOV data, printed | A pipe into another tool |
| `cobertura` | `cobertura-coverage.xml` | GitLab merge requests and Azure DevOps |
| `clover` | `clover.xml` | Jenkins and Atlassian Bamboo |
| `teamcity` | TeamCity service messages | The TeamCity build log and its statistics |
| `html` | A folder of pages: `index.html` and one page per file | A browser |
| `none` | Nothing | |

## write: every configured report

`write` produces every reporter of the `reporters` option. Printed reports, the `text` family and `teamcity`, go to the
function you pass. File reports go to the coverage folder, which is created only when a reporter writes to it.

```ts
const coverage = new CoverageService({
    include: [ 'src/**' ],
    reporters: [ 'text', 'lcov', 'cobertura' ],
    directory: 'reports/coverage'
});

// ... build, run, and collector.add(counts)

const failures = coverage.write(text => process.stdout.write(text));
```

```text
reports/coverage/
├── cobertura-coverage.xml
├── lcov.info
└── lcov-report/
    ├── index.html
    └── src/
        ├── main.ts.html
        └── math.ts.html
```

`write` returns the [threshold](#thresholds) failures, so the caller decides what they do.

## render: one report as a string

`render` returns one report without printing or writing anything, which suits an HTTP upload, a CI annotation,
a database, or a test assertion. It takes any reporter except `html`, which is a folder of pages, and `none`.

```ts
const summary = JSON.parse(coverage.render('json-summary')!);
summary.total.lines.pct; // 80

await fetch('https://ci.example.com/coverage', {
    method: 'POST',
    headers: { 'content-type': 'application/xml' },
    body: coverage.render('cobertura')
});
```

The text reports carry ANSI colors: green from 80%, yellow from 50%, and red below.
Pass `colors: false` for plain text, such as for a log file or a pull request comment:

```ts
coverage.render('text');                          // the table, with ANSI color codes
coverage.render('text', { colors: false });       // the same table, plain
coverage.render('text', { skipFull: true });      // without the files that are fully covered
```

The second argument takes the same [reporter options](#reporter-options) as the `reporters` setting.

### What each format looks like

The examples come from a project of two files, `src/main.ts` and `src/math.ts`, where one function never ran.
The JSON is indented here, and the longer formats are cut to one file.

::: code-group

```text [text]
----------|---------|----------|---------|---------|-------------------
File      | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
----------|---------|----------|---------|---------|-------------------
All files |      80 |       75 |   66.66 |      80 |
 src      |      80 |       75 |   66.66 |      80 |
  main.ts |     100 |      100 |     100 |     100 |
  math.ts |   66.66 |       75 |      50 |   66.66 | 8
----------|---------|----------|---------|---------|-------------------
```

```text [text-summary]
=============================== Coverage summary ===============================
Statements   : 80% ( 4/5 )
Branches     : 75% ( 3/4 )
Functions    : 66.66% ( 2/3 )
Lines        : 80% ( 4/5 )
================================================================================
```

```json [json-summary]
{
    "total": {
        "lines": { "total": 5, "covered": 4, "skipped": 0, "pct": 80 },
        "statements": { "total": 5, "covered": 4, "skipped": 0, "pct": 80 },
        "functions": { "total": 3, "covered": 2, "skipped": 0, "pct": 66.66 },
        "branches": { "total": 4, "covered": 3, "skipped": 0, "pct": 75 }
    },
    "/project/src/math.ts": {
        "lines": { "total": 3, "covered": 2, "skipped": 0, "pct": 66.66 },
        "statements": { "total": 3, "covered": 2, "skipped": 0, "pct": 66.66 },
        "functions": { "total": 2, "covered": 1, "skipped": 0, "pct": 50 },
        "branches": { "total": 4, "covered": 3, "skipped": 0, "pct": 75 }
    }
}
```

```text [lcov]
TN:
SF:/project/src/math.ts
FN:1,sign
FN:7,unused
FNDA:2,sign
FNDA:0,unused
FNF:2
FNH:1
BRDA:2,0,0,0
BRDA:2,1,1,2
BRDA:4,2,2,1
BRDA:4,3,3,1
BRF:4
BRH:3
DA:2,2
DA:4,2
DA:8,0
LF:3
LH:2
end_of_record
```

```xml [cobertura]
<?xml version="1.0" ?>
<!DOCTYPE coverage SYSTEM "http://cobertura.sourceforge.net/xml/coverage-04.dtd">
<coverage lines-valid="5" lines-covered="4" line-rate="0.8" branches-valid="4" branches-covered="3" branch-rate="0.75" ...>
  <sources>
    <source>/project</source>
  </sources>
  <packages>
    <package name="src" line-rate="0.8" branch-rate="0.75">
      <classes>
        <class name="math.ts" filename="src/math.ts" line-rate="0.6667" branch-rate="0.75">
          <methods>
            <method name="sign" hits="2" signature="()V">
              <lines><line number="1" hits="2"/></lines>
            </method>
            <method name="unused" hits="0" signature="()V">
              <lines><line number="7" hits="0"/></lines>
            </method>
          </methods>
          <lines>
            <line number="2" hits="2" branch="true" condition-coverage="50% (1/2)"/>
            <line number="4" hits="2" branch="true" condition-coverage="100% (2/2)"/>
            <line number="8" hits="0" branch="false"/>
          </lines>
        </class>
      </classes>
    </package>
  </packages>
</coverage>
```

```text [teamcity]
##teamcity[blockOpened name='Code Coverage Summary']
##teamcity[buildStatisticValue key='CodeCoverageAbsSCovered' value='4']
##teamcity[buildStatisticValue key='CodeCoverageAbsSTotal' value='5']
##teamcity[buildStatisticValue key='CodeCoverageAbsBCovered' value='3']
##teamcity[buildStatisticValue key='CodeCoverageAbsBTotal' value='4']
...
```

:::

## Producer functions

Every format is also an exported function that takes a [`CollectorService`](api#collectorservice) and returns its
report. They are what `render` and `write` call, for code that keeps a collector of its own:

```ts
import { CollectorService, coberturaReport, jsonSummaryReport, textReport } from '@remotex-labs/xjet-coverage';

const collector = new CollectorService({ include: [ 'src/**' ] });
collector.add(counts);

jsonSummaryReport(collector);                    // '{"total":{"lines":{"total":5,"covered":4,...'
coberturaReport(collector);                      // '<?xml version="1.0" ?>...'
textReport(collector, { skipFull: true });       // the table, with ANSI colors
```

| Function | Returns | Same as |
| --- | --- | --- |
| `textReport(collector, options?)` | The coverage table, with ANSI colors unless `colors` is `false` | `render('text')` |
| `textSummaryReport(collector, options?)` | The four totals, with ANSI colors unless `colors` is `false` | `render('text-summary')` |
| `jsonReport(collector)` | Istanbul's `coverage-final.json` | `render('json')` |
| `jsonSummaryReport(collector)` | `coverage-summary.json` | `render('json-summary')` |
| `lcovReport(collector)` | `lcov.info` | `render('lcov')` |
| `cloverReport(collector, now?)` | `clover.xml` | `render('clover')` |
| `coberturaReport(collector, now?)` | `cobertura-coverage.xml` | `render('cobertura')` |
| `teamcityReport(collector, name?)` | TeamCity service messages | `render('teamcity')` |
| `htmlReport(collector, directory, options?)` | Nothing; writes the HTML pages to `directory` | the `html` reporter of `write` |
| `checkThresholds(collector, thresholds?)` | One message per minimum not met | the return value of `write` |

Paths are relative to the project folder of the collector, its `cwd`.
`now` sets the timestamp of the XML reports, which a test can fix to compare output.

## Options

```ts
const coverage = new CoverageService({
    include: [ 'src/**' ],
    exclude: [ '**/*.spec.ts', 'src/generated/**' ],
    reporters: [ [ 'text', { skipFull: true } ], 'lcov', 'cobertura' ],
    directory: 'reports/coverage',
    thresholds: { global: { lines: 90, branches: 80 } }
}, process.cwd());
```

| Option | Default | Description |
| --- | --- | --- |
| `include` | `[ '**' ]` | Source files to cover, as globs or regular expressions relative to the project folder. |
| `exclude` | specs and `node_modules` | Source files to leave out. |
| `reporters` | `[ 'clover', 'json', 'lcov', 'text' ]` | The reporters that `write` produces, by name or as `[ name, options ]`. |
| `directory` | `'coverage'` | The folder that receives the report files, relative to the project folder. |
| `thresholds` | none | The minimums that make `write` return failures. |
| `all` | `false` | Also report the files that `include` matches but no test loaded, at 0%. |

The second argument is the project folder, `process.cwd()` by default.
The patterns, the paths in the reports, and the coverage folder are all relative to it.
They are the same settings as [xJet's coverage options](https://remotex-labs.github.io/xJet/configuration/coverage),
without Jest's names, which only xJet maps.

### Reporter options

A reporter given as `[ name, options ]`, or the second argument of `render`, takes these options:

| Option | Reporters | Description |
| --- | --- | --- |
| `file` | all | The file name inside the coverage folder; with `write`, a printed reporter then writes to this file instead. |
| `subdir` | `html`, `lcov` | The folder of the HTML report inside the coverage folder. |
| `skipFull` | `text` | Leave out the files whose every metric is 100%. |
| `skipEmpty` | `text`, `html` | Leave out the files that have nothing to cover. |
| `maxCols` | `text` | The widest the table may be, the terminal width by default. |
| `colors` | `text`, `text-summary` | `false` for plain text. A printed report written to a `file` never has colors. |

## Thresholds

`write` and `checkThresholds` return one message for every minimum that is not met, and an empty array when all are:

```ts
const failures = coverage.write(text => process.stdout.write(text));
for (const failure of failures) console.error(failure);
process.exitCode = failures.length ? 1 : 0;
```

```text
Coverage: "global" coverage threshold for lines (90%) not met: 80%
```

Thresholds work as Jest's `coverageThreshold` does:

```ts
thresholds: {
    global: { lines: 90, branches: 80, statements: -10 },
    './src/core/': { lines: 100 },
    './src/parser.ts': { functions: 100 },
    'src/services/*.service.ts': { branches: 70 }
}
```

| Key | Checks |
| --- | --- |
| `global` | Every file that no other key took, together. |
| A folder or file path | The files of that folder, or that file, together; they leave `global`. |
| A glob | Each matching file on its own; they leave `global`. |

- A positive number is the lowest percentage, and a negative number the most items that may stay uncovered.
- A single set of minimums, such as `{ lines: 90 }`, is the same as `{ global: { lines: 90 } }`.
- A key that matches no file is a failure too, as in Jest.

## See also

- [Without xJet](standalone)
- [API](api)
