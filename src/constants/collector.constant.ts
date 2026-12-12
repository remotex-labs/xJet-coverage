/**
 * The files that coverage counts when `include` is not set: every file in the project.
 *
 * @since 1.0.0
 */

export const DEFAULT_INCLUDE: Array<string | RegExp> = [ '**' ];

/**
 * The files that coverage leaves out when `exclude` is not set: the specs and the dependencies.
 *
 * @since 1.0.0
 */

export const DEFAULT_EXCLUDE: Array<string | RegExp> = [ '**/*.spec.ts', '**/*.test.ts', /(^|\/)node_modules\// ];
