/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { xJetConfig } from '@remotex-labs/xjet';

/**
 * Config
 */

export default {
    build: {
        platform: 'node',
        // Loaded from node_modules, since a bundled copy cannot find its native binary or its own binary
        external: [ 'esbuild', 'oxc-parser' ]
    }
} satisfies xJetConfig;
