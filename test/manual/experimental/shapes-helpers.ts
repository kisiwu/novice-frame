import { SchemaShapeOptions } from '@novice1/frame/experimental';
import { StandardJSONSchemaV1 } from '@standard-schema/spec';

/**
 * Overrides the given JSON schema object to adjust $ref references and definitions.
 *
 * @param schema The JSON schema object to override.
 * @returns The overridden JSON schema object.
 */
export const schemaShapeOverride: SchemaShapeOptions<StandardJSONSchemaV1>['override'] = function normalizeSchemaRefs(
  schema
) {
  const defKeys = ['definitions', '$defs'] as const;

  const extractRefKey = (ref: string): string => ref.substring(ref.lastIndexOf('/') + 1);

  const hasNonEmptyObject = (val: unknown): val is Record<string, unknown> =>
    typeof val === 'object' && val !== null && Object.keys(val).length > 0;

  for (const defKey of defKeys) {
    const defs = schema[defKey];
    if (!hasNonEmptyObject(defs)) continue;

    // 1. Handle type 'array' with items.$ref
    if (
      schema.type === 'array' &&
      typeof schema.items === 'object' &&
      schema.items !== null &&
      '$ref' in schema.items &&
      typeof schema.items.$ref === 'string' &&
      schema.items.$ref.startsWith(`#/${defKey}/`)
    ) {
      const refKey = extractRefKey(schema.items.$ref);
      (schema.items as Record<string, unknown>).$ref = `#/components/schemas/${refKey}`;
      delete schema[defKey];
      return schema;
    }

    // 2. Handle root $ref by unwrapping the referenced definition
    if (typeof schema.$ref === 'string') {
      const refKey = extractRefKey(schema.$ref);
      const targetDef = defs[refKey];
      return hasNonEmptyObject(targetDef) ? targetDef : schema;
    }
  }
  return schema;
};
