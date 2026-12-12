/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CollectorService } from '@services/collector.service';
import type { ReportFileInterface } from '@components/interfaces/report-component.interface';

/**
 * Imports
 */

import { rate } from '@components/metric.component';
import { escapeXml, xmlAttributes } from '@components/xml.component';
import { branchesByLine, groupFiles, sortedLines } from '@components/report.component';

/**
 * Renders the coverage as `cobertura-coverage.xml`, the format of Jest's `cobertura` reporter.
 *
 * @param collector - The collected coverage
 * @param now - The time of the report, in milliseconds
 * @returns The XML, with a line break at the end
 *
 * @remarks
 * GitLab and Azure DevOps read this format to show coverage on merge requests.
 * Each folder is a `package`, `main` for the project folder itself, and each file a `class`,
 * with a `method` per function and a `line` per executable line.
 * A line with branches is marked `branch="true"` with its `condition-coverage`.
 *
 * @example
 * ```ts
 * writeFileSync('coverage/cobertura-coverage.xml', coberturaReport(collector));
 * ```
 *
 * @since 1.0.0
 */

export function coberturaReport(collector: CollectorService, now: number = Date.now()): string {
    const total = collector.metrics();
    let xml = '<?xml version="1.0" ?>\n'
        + '<!DOCTYPE coverage SYSTEM "http://cobertura.sourceforge.net/xml/coverage-04.dtd">\n'
        + `<coverage${ xmlAttributes({
            'lines-valid': total.lines.total,
            'lines-covered': total.lines.covered,
            'line-rate': rate(total.lines),
            'branches-valid': total.branches.total,
            'branches-covered': total.branches.covered,
            'branch-rate': rate(total.branches),
            timestamp: now,
            complexity: 0,
            version: '0.1'
        }) }>\n`
        + `  <sources>\n    <source>${ escapeXml(collector.cwd) }</source>\n  </sources>\n  <packages>\n`;

    for (const { path, metrics, files } of groupFiles(collector)) {
        const name = path ? path.replaceAll('/', '.') : 'main';
        xml += `    <package${ xmlAttributes({ name, 'line-rate': rate(metrics.lines), 'branch-rate': rate(metrics.branches) }) }>\n      <classes>\n`;
        for (const file of files) xml += classElement(file);
        xml += '      </classes>\n    </package>\n';
    }

    return `${ xml }  </packages>\n</coverage>\n`;
}

/**
 * Renders the `class` element of one source file.
 *
 * @param report - The file, with its path and metrics
 * @returns The element, with a line break after each line
 *
 * @remarks
 * Each function is a `method` with the line where it starts.
 * A line with branch arms gets the share of arms that ran, as `50% (1/2)`.
 *
 * @since 1.0.0
 */

function classElement({ file, name, metrics }: ReportFileInterface): string {
    const branches = branchesByLine(file);
    let xml = `        <class${ xmlAttributes({ name, filename: file.path, 'line-rate': rate(metrics.lines), 'branch-rate': rate(metrics.branches) }) }>\n`
        + '          <methods>\n';

    for (const { name: method, line, count } of file.functions) {
        xml += `            <method${ xmlAttributes({ name: method, hits: count, signature: '()V' }) }>\n`
            + `              <lines><line${ xmlAttributes({ number: line, hits: count }) }/></lines>\n`
            + '            </method>\n';
    }

    xml += '          </methods>\n          <lines>\n';
    for (const number of sortedLines(file)) {
        const hits = file.lines.get(number);
        const branch = branches.get(number);
        const attributes = branch
            ? { number, hits, branch: 'true', 'condition-coverage': `${ Math.round(branch.covered / branch.total * 100) }% (${ branch.covered }/${ branch.total })` }
            : { number, hits, branch: 'false' };

        xml += `            <line${ xmlAttributes(attributes) }/>\n`;
    }

    return `${ xml }          </lines>\n        </class>\n`;
}
