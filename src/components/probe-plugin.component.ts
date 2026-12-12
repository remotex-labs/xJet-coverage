/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { Loader, Plugin } from 'esbuild';

/**
 * Imports
 */

import { readFile } from 'node:fs/promises';
import { relative } from '@remotex-labs/xmap';
import { SCRIPT } from '@constants/probe.constant';
import { ProbeService } from '@services/probe.service';

/**
 * Returns the esbuild plugin that instruments the files that coverage includes.
 *
 * @param included - Whether a path, relative to the working folder and with `/` separators, is covered
 * @param cwd - The working folder
 * @returns The plugin
 *
 * @remarks
 * Files outside the working folder and `.d.ts` files are never instrumented.
 * Every other script that `included` accepts goes through {@link ProbeService},
 * and keeps the loader of its extension.
 *
 * @example
 * ```ts
 * await build({ entryPoints: [ 'src/main.ts' ], bundle: true, plugins: [ probePlugin(path => path.startsWith('src/')) ] });
 * ```
 *
 * @since 1.0.0
 */

export function probePlugin(included: (path: string) => boolean, cwd: string = process.cwd()): Plugin {
    return {
        name: 'xjet-coverage',
        setup(build): void {
            build.onLoad({ filter: SCRIPT, namespace: 'file' }, async args => {
                const path = relative(cwd, args.path);
                if (args.path.endsWith('.d.ts') || path.startsWith('..') || !included(path)) return undefined;

                return {
                    loader: <Loader> SCRIPT.exec(args.path)![1],
                    contents: new ProbeService(await readFile(args.path, 'utf8'), args.path).instrument()
                };
            });
        }
    };
}
