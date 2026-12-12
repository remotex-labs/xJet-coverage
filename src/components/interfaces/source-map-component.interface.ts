/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { SourceMapInterface, SourceService } from '@remotex-labs/xmap';

/**
 * A source map that a file links, read and ready to look positions up in.
 *
 * @since 1.0.0
 */

export interface LinkedMapInterface {
    /**
     * The map as the file wrote it, with its `sources` untouched.
     *
     * @since 1.0.0
     */

    map: SourceMapInterface;

    /**
     * The service that looks up positions in the map.
     *
     * @since 1.0.0
     */

    service: SourceService;
}

/**
 * The code of a file, apart from the source map that it links.
 *
 * @since 1.0.0
 */

export interface LinkedSourceInterface {
    /**
     * The code without the `sourceMappingURL` comment, or the source as it is when the map could not be read.
     *
     * @since 1.0.0
     */

    code: string;

    /**
     * The map that the comment linked, when there was one and it could be read.
     *
     * @since 1.0.0
     */

    input?: LinkedMapInterface;
}
