/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CollectorService } from '@services/collector.service';
import type { FileCoverageInterface } from '@services/interfaces/collector-service.interface';
import type { TextReportOptionsInterface, TextRowInterface } from '@providers/interfaces/text-provider.interface';

/**
 * Imports
 */

import { xterm } from '@remotex-labs/xansi';
import { groupFiles, sortedLines } from '@components/report.component';
import { colorByWatermark, percent } from '@components/metric.component';
import { TEXT_COLUMNS, UNCOVERED_HEADER } from '@constants/report.constant';

/**
 * Renders the coverage table, laid out as Jest's `text` reporter lays it out.
 *
 * @param collector - The collected coverage
 * @param options - The reporter options
 * @returns The table, without a line break at the end
 *
 * @remarks
 * The `All files` row comes first, then a row per folder with its files under it, indented.
 * Folders and files are sorted by name, and a file in the project folder itself sits under `All files`.
 * Percentages read as Istanbul prints them, such as `85.71`, `50`, or `100`,
 * and each one is green from 80, yellow from 50, and red below.
 *
 * The uncovered lines of a file are ranges, such as `3-5,9`.
 * A list too long for `maxCols` keeps its end after `...`, as Istanbul does.
 * The files and folders come from {@link groupFiles}, which computes the metrics of each file once.
 *
 * @example
 * ```ts
 * console.log(textReport(collector, { colors: false }));
 * ```
 *
 * ```text
 * -----------|---------|----------|---------|---------|-------------------
 * File       | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
 * -----------|---------|----------|---------|---------|-------------------
 * All files  |   92.85 |       50 |     100 |   92.85 |
 *  src       |   92.85 |       50 |     100 |   92.85 |
 *   math.ts  |    87.5 |       50 |     100 |    87.5 | 8
 * -----------|---------|----------|---------|---------|-------------------
 * ```
 *
 * @since 1.0.0
 */

export function textReport(collector: CollectorService, options: TextReportOptionsInterface = {}): string {
    const { colors = true } = options;
    const rows: Array<TextRowInterface> = [{ name: 'All files', metrics: collector.metrics(), missing: '' }];
    for (const folder of groupFiles(collector, options)) {
        if (folder.path) rows.push({ name: ` ${ folder.path }`, metrics: folder.metrics, missing: '' });
        const indent = folder.path ? '  ' : ' ';
        for (const { file, name, metrics } of folder.files) rows.push({ name: indent + name, metrics, missing: uncovered(file) });
    }

    let nameWidth = 4;
    for (const { name } of rows) if (name.length > nameWidth) nameWidth = name.length;

    let fixed = nameWidth + 4;
    let rule = '-'.repeat(nameWidth + 1);
    let header = 'File'.padEnd(nameWidth);
    for (const [ title ] of TEXT_COLUMNS) {
        fixed += title.length + 3;
        rule += `|${ '-'.repeat(title.length + 2) }`;
        header += ` | ${ title }`;
    }

    const width = Math.max(UNCOVERED_HEADER.length, (options.maxCols ?? (process.stdout.columns || 100)) - fixed);
    rule += `|${ '-'.repeat(width + 2) }`;
    header += ` | ${ UNCOVERED_HEADER.padEnd(width) } `;

    let table = `${ rule }\n${ header }\n${ rule }\n`;
    for (const row of rows) table += `${ line(row, nameWidth, width, colors) }\n`;

    return table + rule;
}

/**
 * Renders one row of the table.
 *
 * @param row - The row
 * @param nameWidth - The width of the first column
 * @param width - The width of the uncovered lines column
 * @param colors - Whether to color the cells
 * @returns The row, ending with one space as Istanbul ends it
 *
 * @remarks
 * A list of uncovered lines too long for its column is cut from the front, as Istanbul does,
 * so the last uncovered lines stay in view.
 *
 * @since 1.0.0
 */

function line({ name, metrics, missing }: TextRowInterface, nameWidth: number, width: number, colors: boolean): string {
    let text = colorByWatermark(percent(metrics.lines), name.padEnd(nameWidth), colors);
    for (const [ title, metric ] of TEXT_COLUMNS) {
        const value = percent(metrics[metric]);
        text += ` | ${ colorByWatermark(value, String(value).padStart(title.length), colors) }`;
    }

    const shown = (missing.length > width ? `...${ missing.slice(missing.length - Math.max(0, width - 3)) }` : missing).padEnd(width);

    return `${ text } | ${ colors ? xterm.red(shown) : shown } `;
}

/**
 * Lists the uncovered lines of a file as ranges, the way Istanbul writes them.
 *
 * @param file - The file coverage
 * @returns The ranges, such as `3-5,9`, or an empty string when every line ran
 *
 * @remarks
 * Two lines join a range only when they are next to each other,
 * so a line that holds no statement breaks the range even between two uncovered lines.
 *
 * @since 1.0.0
 */

function uncovered(file: FileCoverageInterface): string {
    const lines: Array<number> = [];
    for (const line of sortedLines(file)) if (file.lines.get(line) === 0) lines.push(line);

    let ranges = '';
    for (let index = 0; index < lines.length; index++) {
        const start = lines[index];
        while (lines[index + 1] === lines[index] + 1) index++;
        ranges += `${ ranges ? ',' : '' }${ start === lines[index] ? start : `${ start }-${ lines[index] }` }`;
    }

    return ranges;
}
