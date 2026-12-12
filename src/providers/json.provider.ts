/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CollectorService } from '@services/collector.service';
import type { FileCoverageInterface } from '@services/interfaces/collector-service.interface';
import type { IstanbulFileCoverageInterface, IstanbulLocationInterface } from '@providers/interfaces/json-provider.interface';

/**
 * Imports
 */

import { readLines, sortedLines } from '@components/report.component';

/**
 * Renders the coverage as `coverage-final.json`, the Istanbul format that Jest writes.
 *
 * @param collector - The collected coverage
 * @returns The JSON text, keyed by the absolute path of each file
 *
 * @remarks
 * WebStorm and other IDEs import this file to color covered and uncovered lines in the editor.
 * Each executable line is one statement that spans the code of the line,
 * and each function and branch spans from its position to the end of its line.
 *
 * @example
 * ```ts
 * writeFileSync('coverage/coverage-final.json', jsonReport(collector));
 * ```
 *
 * @since 1.0.0
 */

export function jsonReport(collector: CollectorService): string {
    const files: Record<string, IstanbulFileCoverageInterface> = {};
    for (const file of collector.files.values()) files[file.file] = istanbulFile(file);

    return JSON.stringify(files);
}

/**
 * Converts the coverage of one file to the Istanbul format.
 *
 * @param file - The file coverage
 * @returns The Istanbul file coverage
 *
 * @remarks
 * The source is read once to find where each line starts and ends.
 * A source that cannot be read gives empty spans, so the counts still come through.
 * Each branch arm is its own branch with one location, since the probe counts arms on their own.
 *
 * @example
 * ```ts
 * istanbulFile(collector.files.get(path)!).s; // { 0: 1, 1: 0 }
 * ```
 *
 * @since 1.0.0
 */

export function istanbulFile(file: FileCoverageInterface): IstanbulFileCoverageInterface {
    const text = readLines(file.file);
    const result: IstanbulFileCoverageInterface = { path: file.file, statementMap: {}, fnMap: {}, branchMap: {}, s: {}, f: {}, b: {} };

    let id = 0;
    for (const line of sortedLines(file)) {
        result.statementMap[id] = span(text, line, firstColumn(text[line - 1]));
        result.s[id++] = file.lines.get(line)!;
    }

    id = 0;
    for (const { name, line, column, count } of file.functions) {
        const loc = span(text, line, column - 1);
        result.fnMap[id] = { name, decl: loc, loc, line };
        result.f[id++] = count;
    }

    id = 0;
    for (const { line, column, count } of file.branches) {
        const loc = span(text, line, column - 1);
        result.branchMap[id] = { loc, type: 'branch', locations: [ loc ], line };
        result.b[id++] = [ count ];
    }

    return result;
}

/**
 * Returns the span from a position to the end of its line.
 *
 * @param text - The lines of the source
 * @param line - The 1-based line
 * @param column - The 0-based column where the span starts
 * @returns The span
 *
 * @remarks
 * The span never ends before it starts, even on a line that the source no longer has.
 *
 * @since 1.0.0
 */

function span(text: Array<string>, line: number, column: number): IstanbulLocationInterface {
    return { start: { line, column }, end: { line, column: Math.max(column, (text[line - 1] ?? '').length) } };
}

/**
 * Returns the column of the first character that is not white space.
 *
 * @param line - The line text
 * @returns The 0-based column, `0` for a blank or missing line
 *
 * @remarks
 * A statement span starts there, so the editor marks the code and not its indentation.
 *
 * @since 1.0.0
 */

function firstColumn(line: string = ''): number {
    const column = line.search(/\S/);

    return column < 0 ? 0 : column;
}
