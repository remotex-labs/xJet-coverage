/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CollectorService } from '@services/collector.service';
import type { MetricsInterface } from '@services/interfaces/collector-service.interface';
import type { ReportFileInterface } from '@components/interfaces/report-component.interface';
import type { HtmlReportOptionsInterface } from '@providers/interfaces/html-provider.interface';

/**
 * Imports
 */

import { join } from '@remotex-labs/xmap';
import { escapeXml } from '@components/xml.component';
import { isFull, percent, watermark } from '@components/metric.component';
import { groupFiles, readLines, writeReport } from '@components/report.component';
import { HTML_STYLE, METRIC_NAMES, PARENT_STEPS } from '@constants/report.constant';

/**
 * Writes the HTML coverage report: an index of every folder and file, and a page per file with its source.
 *
 * @param collector - The collected coverage
 * @param directory - The folder to write the report to
 * @param options - The reporter options
 *
 * @remarks
 * The index lists the four metrics of the run, of each folder, and of each file,
 * colored by Istanbul's watermarks.
 * A file page shows every line with its hit count, run lines in green and lines that never ran in red.
 * It is what Jest's `html` reporter writes, and what `lcov` writes into `lcov-report/`.
 *
 * A file outside the project gets its page under `_external`, so nothing lands outside the report folder.
 *
 * @example
 * ```ts
 * htmlReport(collector, 'coverage/lcov-report');
 * ```
 *
 * @since 1.0.0
 */

export function htmlReport(collector: CollectorService, directory: string, options: HtmlReportOptionsInterface = {}): void {
    let rows = '';
    for (const folder of groupFiles(collector, options)) {
        if (folder.path) rows += row(`<strong>${ escapeXml(folder.path) }/</strong>`, folder.metrics);
        const indent = folder.path ? '&nbsp;&nbsp;' : '';

        for (const file of folder.files) {
            const path = file.file.path.replace(PARENT_STEPS, '_external/');
            rows += row(`${ indent }<a href="${ escapeXml(path) }.html">${ escapeXml(file.name) }</a>`, file.metrics);
            writeReport(join(directory, `${ path }.html`), filePage(file, path));
        }
    }

    const head = '<tr><th>File</th><th>Statements</th><th>Branches</th><th>Functions</th><th>Lines</th></tr>';
    writeReport(join(directory, 'index.html'), page('Coverage report', `<h1>All files</h1>${ summary(collector.metrics()) }<table>${ head }${ rows }</table>`));
}

/**
 * Renders one row of the index.
 *
 * @param name - The name cell, as HTML
 * @param metrics - The metrics of the row
 * @returns The row
 *
 * @remarks
 * Each cell shows the percentage and the counts, on the color of its watermark.
 * The name cell takes the watermark of the lines, or `high` when everything is covered.
 *
 * @since 1.0.0
 */

function row(name: string, metrics: MetricsInterface): string {
    let cells = '';
    for (const metric of METRIC_NAMES) {
        const value = percent(metrics[metric]);
        cells += `<td class="${ watermark(value) }">${ value }% <small>(${ metrics[metric].covered }/${ metrics[metric].total })</small></td>`;
    }

    return `<tr><td class="${ isFull(metrics) ? 'high' : watermark(percent(metrics.lines)) }">${ name }</td>${ cells }</tr>`;
}

/**
 * Renders the totals above a table or a source.
 *
 * @param metrics - The metrics
 * @returns The summary line
 *
 * @remarks
 * The metrics come in Jest's order: statements, branches, functions, and lines.
 *
 * @since 1.0.0
 */

function summary(metrics: MetricsInterface): string {
    let parts = '';
    for (const metric of METRIC_NAMES) {
        parts += `<span><strong>${ percent(metrics[metric]) }%</strong> ${ metric } ${ metrics[metric].covered }/${ metrics[metric].total }</span>`;
    }

    return `<p class="summary">${ parts }</p>`;
}

/**
 * Renders the page of one source file.
 *
 * @param report - The file, with its metrics
 * @param path - The path of the page in the report, without `.html`
 * @returns The page
 *
 * @remarks
 * A line without a statement has no count and no color.
 * A source that cannot be read shows a note in its place, so the report still links to every file.
 *
 * @since 1.0.0
 */

function filePage({ file, metrics }: ReportFileInterface, path: string): string {
    const source = readLines(file.file);
    if (!source.length) source.push('(the source file could not be read)');

    let lines = '';
    for (let index = 0; index < source.length; index++) {
        const count = file.lines.get(index + 1);
        const state = count === undefined ? '' : count > 0 ? 'hit' : 'miss';
        lines += `<tr class="${ state }"><td class="n">${ index + 1 }</td><td class="c">${ count === undefined ? '' : `${ count }×` }</td>`
            + `<td><pre>${ escapeXml(source[index]) || ' ' }</pre></td></tr>`;
    }

    const back = `<a href="${ '../'.repeat(path.split('/').length - 1) }index.html">All files</a>`;

    return page(path, `<p>${ back } / ${ escapeXml(path) }</p>${ summary(metrics) }<table class="code">${ lines }</table>`);
}

/**
 * Wraps a body in a complete page.
 *
 * @param title - The page title
 * @param body - The body HTML
 * @returns The page, with a line break at the end
 *
 * @remarks
 * Every page carries the same inline styles, so the report works from the file system without a server.
 *
 * @since 1.0.0
 */

function page(title: string, body: string): string {
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        + `<title>${ escapeXml(title) }</title><style>${ HTML_STYLE }</style></head><body>${ body }</body></html>\n`;
}
