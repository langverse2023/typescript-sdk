/**
 * v1-compat helpers for the deprecated schema-argument forms of
 * `setRequestHandler` / `setNotificationHandler` / `request`.
 *
 * v1 accepted a Zod object whose `.shape.method` is `z.literal('<method>')`.
 * v2 takes the method string directly. These helpers detect the v1 form and
 * extract the literal so the deprecated overloads can forward to the v2 path.
 *
 * @internal
 */

/**
 * Minimal structural type for a Zod object schema. The `method` literal is
 * checked at runtime by {@link extractMethodLiteral}; the type-level constraint
 * is intentionally loose because zod v4's `ZodLiteral` doesn't surface `.value`
 * in its declared type (only at runtime).
 */
export interface ZodLikeRequestSchema {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    shape: any;
    parse(input: unknown): unknown;
}

/** True if `arg` looks like a Zod object schema (has `.shape` and `.parse`). */
export function isZodLikeSchema(arg: unknown): arg is ZodLikeRequestSchema {
    return (
        typeof arg === 'object' &&
        arg !== null &&
        'shape' in arg &&
        typeof (arg as { parse?: unknown }).parse === 'function'
    );
}

/**
 * Extracts the string value from a Zod-like schema's `shape.method` literal.
 * Throws if no string `method` literal is present.
 */
export function extractMethodLiteral(schema: ZodLikeRequestSchema): string {
    const methodField = (schema.shape as Record<string, unknown> | undefined)?.method as
        | { value?: unknown; def?: { values?: unknown[] } }
        | undefined;
    const value = methodField?.value ?? methodField?.def?.values?.[0];
    if (typeof value !== 'string') {
        throw new TypeError(
            'v1-compat: schema passed to setRequestHandler/setNotificationHandler is missing a string `method` literal'
        );
    }
    return value;
}
