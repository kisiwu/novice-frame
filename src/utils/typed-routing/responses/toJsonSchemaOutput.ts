import type { StandardSchemaV1, StandardJSONSchemaV1 } from '@standard-schema/spec';

export type JsonSchemaOutput<S> = S extends StandardJSONSchemaV1
  ? ReturnType<S['~standard']['jsonSchema']['output']>
  : unknown;

export function toJsonSchemaOutput<S extends StandardJSONSchemaV1>(
  schema: S,
  target: StandardJSONSchemaV1.Target = 'draft-2020-12' // We use the most widely supported draft version (Unfortunately not 'openapi-3.0')
): JsonSchemaOutput<S> {
  // Get the JSON Schema representing the parsed output type
  const outputJsonSchema = schema['~standard'].jsonSchema.output({ target });
  return outputJsonSchema as JsonSchemaOutput<S>;
}

export function isStandardJSONSchemaV1(schema: unknown): schema is StandardJSONSchemaV1 {
  return !!(
    schema &&
    (typeof schema === 'object' || typeof schema === 'function') &&
    '~standard' in schema &&
    schema['~standard'] &&
    typeof schema['~standard'] === 'object' &&
    'jsonSchema' in schema['~standard'] &&
    schema['~standard'].jsonSchema &&
    typeof schema['~standard'].jsonSchema === 'object' &&
    'output' in schema['~standard'].jsonSchema &&
    typeof schema['~standard'].jsonSchema.output === 'function'
  );
}

export function isStandardSchemaV1(schema: unknown): schema is StandardSchemaV1 {
  return !!(
    schema &&
    (typeof schema === 'object' || typeof schema === 'function') &&
    '~standard' in schema &&
    schema['~standard'] &&
    typeof schema['~standard'] === 'object' &&
    'validate' in schema['~standard'] &&
    typeof schema['~standard'].validate === 'function'
  );
}
