/**
 * Imports
 */

import { isGlob } from '@remotex-labs/xglob';
import { resolve } from '@remotex-labs/xmap';
import { SCRIPT } from '@constants/probe.constant';
import { collectFiles } from '@remotex-labs/xglob/node';

/**
 * Returns the folder that a pattern can match files in, relative to the project folder.
 *
 * @param pattern - A glob, or a regular expression
 * @returns The path before the first glob segment, or an empty string for the whole project
 *
 * @remarks
 * A regular expression can match anywhere, so it searches the whole project.
 * A glob without a wildcard names one file, so its folder is searched.
 *
 * @example
 * ```ts
 * patternBase('src/**');        // 'src'
 * patternBase('./src/*.ts');    // 'src'
 * patternBase('src/index.ts');  // 'src'
 * patternBase(/fixtures/);      // ''
 * ```
 *
 * @since 1.1.0
 */

export function patternBase(pattern: string | RegExp): string {
    if (typeof pattern !== 'string') return '';

    const segments = (pattern.startsWith('./') ? pattern.slice(2) : pattern).split('/');
    let index = 0;
    while (index < segments.length - 1 && !isGlob(segments[index])) index++;

    return segments.slice(0, index).join('/');
}

/**
 * Lists the source files of the project that coverage covers, whether a test loaded them or not.
 *
 * @param cwd - The project folder
 * @param include - The patterns of the covered files, which decide where to search
 * @param included - Whether a path, relative to the project folder and with `/` separators, is covered
 * @returns The absolute paths of the covered scripts, `.d.ts` files left out
 *
 * @remarks
 * Only the folders that a pattern can match are searched, so `src/**` never walks `node_modules`.
 * A folder inside another one that is already searched is searched once.
 * Names that start with a dot are skipped, as xGlob skips them.
 *
 * @example
 * ```ts
 * sourceFiles('/project', [ 'src/**' ], collector.included);
 * // [ '/project/src/index.ts', '/project/src/services/math.service.ts' ]
 * ```
 *
 * @since 1.1.0
 */

export function sourceFiles(cwd: string, include: ReadonlyArray<string | RegExp>, included: (path: string) => boolean): Array<string> {
    const bases: Array<string> = [];
    for (const base of include.map(patternBase).sort()) {
        const last = bases[bases.length - 1];
        if (last === undefined || (last !== '' && base !== last && !base.startsWith(`${ last }/`))) bases.push(base);
    }

    const files: Array<string> = [];
    for (const base of bases) {
        for (const file of collectFiles(resolve(cwd, base), [ '**' ])) {
            const path = base ? `${ base }/${ file }` : file;
            if (SCRIPT.test(path) && !path.endsWith('.d.ts') && included(path)) files.push(resolve(cwd, path));
        }
    }

    return files;
}
