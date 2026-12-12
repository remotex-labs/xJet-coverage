/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { xBuildConfig } from '@remotex-labs/xbuild';

/**
 * Imports
 */

import { version } from 'process';
import pkg from './package.json' with { type: 'json' };

/**
 * Config build
 */

export const config: xBuildConfig = {
    variants: {
        index: {
            esbuild: {
                bundle: true,
                minify: true,
                target: [ `node${ version.slice(1) }` ],
                outdir: 'dist',
                format: 'esm',
                platform: 'node',
                packages: 'external',
                sourcemap: 'linked',
                sourceRoot: `https://github.com/remotex-labs/xJet-coverage/tree/v${ pkg.version }/`,
                entryPoints: {
                    'index': 'src/index.ts'
                }
            }
        }
    }
};
