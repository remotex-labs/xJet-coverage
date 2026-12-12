/**
 * The percentages where coverage turns from red to yellow, and from yellow to green, as in Istanbul.
 *
 * @remarks
 * A `const enum` leaves no object behind, so each comparison reads a plain number.
 *
 * @since 1.0.0
 */

export const enum Watermark {
    MEDIUM = 50,
    HIGH = 80
}

/**
 * The percentage columns of the text report, in Istanbul's order, with the metric that each one shows.
 *
 * @since 1.0.0
 */

export const TEXT_COLUMNS = [
    [ '% Stmts', 'statements' ],
    [ '% Branch', 'branches' ],
    [ '% Funcs', 'functions' ],
    [ '% Lines', 'lines' ]
] as const;

/**
 * The header of the uncovered lines column of the text report.
 *
 * @since 1.0.0
 */

export const UNCOVERED_HEADER = 'Uncovered Line #s';

/**
 * The metrics in the order that Jest reports them, by thresholds, the HTML report, and the text summary.
 *
 * @since 1.0.0
 */

export const METRIC_NAMES = [ 'statements', 'branches', 'functions', 'lines' ] as const;

/**
 * The characters that XML text cannot hold as they are: the five that need an entity,
 * and the control characters that XML 1.0 forbids, which are dropped.
 *
 * @remarks
 * Tab, line feed, and carriage return are allowed, so the range skips them.
 *
 * @since 1.0.0
 */

 
export const XML_ESCAPE = /[\x00-\x08\x0B\x0C\x0E-\x1F&"'<>]/g;

/**
 * The entity of each character that XML escapes.
 *
 * @remarks
 * A control character has no entry, so it is replaced with nothing.
 *
 * @since 1.0.0
 */

export const XML_ENTITIES: Readonly<Record<string, string>> = { '&': '&amp;', '"': '&quot;', '\'': '&apos;', '<': '&lt;', '>': '&gt;' };

/**
 * The `../` steps at the start of a path outside the project folder.
 *
 * @remarks
 * The HTML report replaces them with `_external/`, so it never writes a page outside its own folder.
 *
 * @since 1.0.0
 */

export const PARENT_STEPS = /^(\.\.\/)+/;

/**
 * The TeamCity statistic keys, with the metric and the count that each one reports.
 *
 * @since 1.0.0
 */

export const TEAMCITY_KEYS = [
    [ 'CodeCoverageAbsSCovered', 'statements', 'covered' ],
    [ 'CodeCoverageAbsSTotal', 'statements', 'total' ],
    [ 'CodeCoverageAbsBCovered', 'branches', 'covered' ],
    [ 'CodeCoverageAbsBTotal', 'branches', 'total' ],
    [ 'CodeCoverageAbsMCovered', 'functions', 'covered' ],
    [ 'CodeCoverageAbsMTotal', 'functions', 'total' ],
    [ 'CodeCoverageAbsLCovered', 'lines', 'covered' ],
    [ 'CodeCoverageAbsLTotal', 'lines', 'total' ]
] as const;

/**
 * The width of the text summary, and of its rules.
 *
 * @since 1.0.0
 */

export const SUMMARY_WIDTH = 80;

/**
 * The styles shared by every page of the HTML report, with a dark scheme.
 *
 * @since 1.0.0
 */

export const HTML_STYLE = `
body{font:14px/1.4 system-ui,sans-serif;margin:24px;color:#222}h1{font-size:20px}a{color:#0b62c4;text-decoration:none}
table{border-collapse:collapse;width:100%}th,td{padding:4px 8px;border-bottom:1px solid #e4e4e4;text-align:right}
th:first-child,td:first-child{text-align:left}.high{background:#e6f5d0}.medium{background:#fff4c2}.low{background:#fce1e5}
.summary span{margin-right:16px}pre{margin:0;font:13px/1.5 ui-monospace,monospace}
.code td{padding:0 8px;border:0;text-align:left;vertical-align:top}.code .n{color:#999;text-align:right;user-select:none}
.code .c{color:#777;text-align:right}.hit{background:#e6f5d0}.miss{background:#fce1e5}
@media (prefers-color-scheme:dark){body{background:#1b1b1f;color:#ddd}a{color:#6cb6ff}th,td{border-color:#333}
.high,.hit{background:#1f3a1f}.medium{background:#3a3418}.low,.miss{background:#45202a}}`;
