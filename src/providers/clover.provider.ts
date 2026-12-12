/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CollectorService } from '@services/collector.service';
import type { MetricsInterface } from '@services/interfaces/collector-service.interface';
import type { ReportFileInterface } from '@components/interfaces/report-component.interface';

/**
 * Imports
 */

import { xmlAttributes } from '@components/xml.component';
import { branchesByLine, groupFiles, sortedLines } from '@components/report.component';

/**
 * Renders the coverage as `clover.xml`, the format of Jest's `clover` reporter.
 *
 * @param collector - The collected coverage
 * @param now - The time of the report, in milliseconds
 * @returns The XML, with a line break at the end
 *
 * @remarks
 * Files sit in one `package` per folder, named with dots as Istanbul names them, such as `src.services`.
 * Files in the project folder itself sit directly in the project.
 * Each executable line is a `stmt` line, and a line with branches is a `cond` line
 * whose `truecount` and `falsecount` are its covered and uncovered branches.
 * Jenkins and Bamboo read this format.
 *
 * @example
 * ```ts
 * writeFileSync('coverage/clover.xml', cloverReport(collector));
 * ```
 *
 * @since 1.0.0
 */

export function cloverReport(collector: CollectorService, now: number = Date.now()): string {
    const folders = groupFiles(collector);
    const total = collector.metrics();
    const project = xmlAttributes({
        elements: total.statements.total + total.branches.total + total.functions.total,
        coveredelements: total.statements.covered + total.branches.covered + total.functions.covered,
        complexity: 0,
        loc: total.lines.total,
        ncloc: total.lines.total,
        packages: folders.length,
        files: collector.files.size,
        classes: collector.files.size
    });

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
        + `<coverage${ xmlAttributes({ generated: now, clover: '3.2.0' }) }>\n`
        + `  <project${ xmlAttributes({ timestamp: now, name: 'All files' }) }>\n`
        + `    <metrics${ cloverMetrics(total) }${ project }/>\n`;

    for (const folder of folders) {
        if (!folder.path) {
            for (const file of folder.files) xml += fileElement(file, '    ');
            continue;
        }

        xml += `    <package${ xmlAttributes({ name: folder.path.replaceAll('/', '.') }) }>\n      <metrics${ cloverMetrics(folder.metrics) }/>\n`;
        for (const file of folder.files) xml += fileElement(file, '      ');
        xml += '    </package>\n';
    }

    return `${ xml }  </project>\n</coverage>\n`;
}

/**
 * Renders the `file` element of one source.
 *
 * @param report - The file, with its metrics
 * @param indent - The indentation of the element
 * @returns The element, with a line break after each line
 *
 * @remarks
 * Lines come in order, and a line with branch arms is a `cond` line with its counts.
 *
 * @since 1.0.0
 */

function fileElement({ file, name, metrics }: ReportFileInterface, indent: string): string {
    const branches = branchesByLine(file);
    let xml = `${ indent }<file${ xmlAttributes({ name, path: file.file }) }>\n${ indent }  <metrics${ cloverMetrics(metrics) }/>\n`;
    for (const num of sortedLines(file)) {
        const count = file.lines.get(num);
        const branch = branches.get(num);
        const attributes = branch
            ? { num, count, type: 'cond', truecount: branch.covered, falsecount: branch.total - branch.covered }
            : { num, count, type: 'stmt' };

        xml += `${ indent }  <line${ xmlAttributes(attributes) }/>\n`;
    }

    return `${ xml }${ indent }</file>\n`;
}

/**
 * Renders the attributes of a Clover `metrics` element.
 *
 * @param metrics - The metrics
 * @returns The attributes, each with a leading space
 *
 * @remarks
 * Clover calls branches conditionals and functions methods.
 *
 * @since 1.0.0
 */

function cloverMetrics(metrics: MetricsInterface): string {
    return xmlAttributes({
        statements: metrics.statements.total,
        coveredstatements: metrics.statements.covered,
        conditionals: metrics.branches.total,
        coveredconditionals: metrics.branches.covered,
        methods: metrics.functions.total,
        coveredmethods: metrics.functions.covered
    });
}
