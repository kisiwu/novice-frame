import type { StandardJSONSchemaV1 } from '@standard-schema/spec';

//@TODO
export function toJsonSchemaOutput(schema: StandardJSONSchemaV1) {
  // Get the JSON Schema representing the parsed output type
  const outputJsonSchema = schema['~standard'].jsonSchema.output({
    target: 'draft-2020-12',
  });

  return { outputJsonSchema };
}
