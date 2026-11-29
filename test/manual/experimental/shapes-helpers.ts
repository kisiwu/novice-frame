import { SchemaShapeOptions } from '@novice1/frame/experimental';
import { StandardJSONSchemaV1 } from '@standard-schema/spec';

/**
 * Overrides the given JSON schema object to adjust $ref references and definitions.
 *
 * @param schema The JSON schema object to override.
 * @returns The overridden JSON schema object.
 */
export const schemaShapeOverride: SchemaShapeOptions<StandardJSONSchemaV1>['override'] = (schema) => {
  // type 'array': handle items with $ref
  if (
    schema.type === 'array' &&
    schema.definitions &&
    typeof schema.definitions === 'object' &&
    Object.keys(schema.definitions).length > 0 &&
    schema.items &&
    typeof schema.items === 'object' &&
    '$ref' in schema.items &&
    typeof schema.items.$ref === 'string'
  ) {
    if (schema.items.$ref.startsWith('#/definitions/')) {
      const ref = schema.items.$ref.lastIndexOf('/');
      const refKey = schema.items.$ref.substring(ref + 1);
      schema.items.$ref = `#/components/schemas/${refKey}`;
      delete schema.definitions;
      return schema;
    }
  }
  // $ref: remove the wrapper and directly use the first definition if there's only one
  if (
    typeof schema.$ref === 'string' &&
    schema.definitions &&
    typeof schema.definitions === 'object' &&
    Object.keys(schema.definitions).length > 0
  ) {
    const ref = schema.$ref.lastIndexOf('/');
    const refKey = schema.$ref.substring(ref + 1);
    const value = (schema.definitions as Record<string, unknown>)[refKey];
    return value ? (value as Record<string, unknown>) : schema;
  }
  return schema;
};
