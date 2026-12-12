/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CollectorService } from '@services/collector.service';

/**
 * Imports
 */

import { sortedLines } from '@components/report.component';

/**
 * Renders the coverage as LCOV, the format that Codecov, Coveralls, SonarQube, and editor plugins read.
 *
 * @param collector - The collected coverage
 * @returns The `lcov.info` content, with a line break at the end
 *
 * @remarks
 * Each file is one record: its functions (`FN`, `FNDA`), its branch arms (`BRDA`),
 * and its lines (`DA`) in order, each group closed by its found and hit totals.
 * Each branch arm is its own block, since the probe counts arms on their own.
 *
 * @example
 * ```ts
 * writeFileSync('coverage/lcov.info', lcovReport(collector));
 * ```
 *
 * @since 1.0.0
 */

export function lcovReport(collector: CollectorService): string {
    let lcov = '';
    for (const file of collector.files.values()) {
        const { functions, branches, lines } = collector.metrics(file);
        lcov += `TN:\nSF:${ file.file }\n`;

        for (const { line, name } of file.functions) lcov += `FN:${ line },${ name }\n`;
        for (const { count, name } of file.functions) lcov += `FNDA:${ count },${ name }\n`;
        lcov += `FNF:${ functions.total }\nFNH:${ functions.covered }\n`;

        let index = 0;
        for (const { line, count } of file.branches) lcov += `BRDA:${ line },${ index },${ index++ },${ count }\n`;
        lcov += `BRF:${ branches.total }\nBRH:${ branches.covered }\n`;

        for (const line of sortedLines(file)) lcov += `DA:${ line },${ file.lines.get(line) }\n`;
        lcov += `LF:${ lines.total }\nLH:${ lines.covered }\nend_of_record\n`;
    }

    return lcov || '\n';
}
