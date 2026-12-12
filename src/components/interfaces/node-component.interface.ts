/**
 * A node of the ESTree that oxc returns, with its UTF-16 offsets.
 *
 * @remarks
 * Only the fields that the probe reads are typed.
 * The walk reaches every other child through the visitor keys of oxc, so the rest stay `unknown`.
 *
 * @since 1.0.0
 */

export type NodeType = {
    end: number;
    type: string;
    start: number;
    id?: NodeType | null;
    key?: NodeType;
    kind?: string;
    name?: string;
    left?: NodeType;
    right?: NodeType;
    value?: NodeType | null;
    body?: NodeType | Array<NodeType> | null;
    declare?: boolean;
    computed?: boolean;
    directive?: string | null;
    alternate?: NodeType | null;
    consequent?: NodeType | Array<NodeType>;
    declaration?: NodeType | null;
    [key: string]: unknown;
};
