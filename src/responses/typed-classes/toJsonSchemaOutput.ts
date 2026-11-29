import type { StandardJSONSchemaV1 } from '@standard-schema/spec';

export type JsonSchemaOutput<S> = S extends StandardJSONSchemaV1
  ? ReturnType<S['~standard']['jsonSchema']['output']>
  : unknown;

export function toJsonSchemaOutput<S extends StandardJSONSchemaV1>(schema: S): JsonSchemaOutput<S> {
  // Get the JSON Schema representing the parsed output type
  const outputJsonSchema = schema['~standard'].jsonSchema.output({ target: 'openapi-3.0' });
  return outputJsonSchema as JsonSchemaOutput<S>;
}

export function isStandardJSONSchemaV1(schema: unknown): schema is StandardJSONSchemaV1 {
  return !!(
    schema &&
    typeof schema === 'object' &&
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
