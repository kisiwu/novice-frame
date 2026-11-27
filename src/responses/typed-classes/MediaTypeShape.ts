import { ExampleShape } from './ExampleShape';
import { SchemaShape } from './SchemaShape';
import {
  type ExampleObject,
  type MediaTypeObject,
  MediaTypeUtil,
  type ReferenceObject,
  type SchemaObject,
} from '@novice1/api-doc-generator';

export interface MediaTypeShapeConfig<S = unknown> extends Omit<Omit<MediaTypeObject, 'examples'>, 'schema'> {
  examples?: Record<string, ExampleObject | ReferenceObject | ExampleShape>;
  schema?: SchemaObject | ReferenceObject | SchemaShape<S>;
}

export class MediaTypeShape<const S = unknown> extends MediaTypeUtil {
  constructor(mediaType?: MediaTypeShapeConfig<S>) {
    if (mediaType) {
      const { examples, schema, ...rest } = mediaType;
      super(rest);
      if (examples) {
        this.setExamples(examples);
      }
      if (schema) {
        if (schema instanceof SchemaShape) {
          this.setSchema(schema);
        } else {
          this.setSchema(schema);
        }
      }
    } else {
      super();
    }
  }

  setExamples(examples: Record<string, ExampleObject | ReferenceObject | ExampleShape>, noRef?: boolean): this {
    const value: Record<string, ExampleObject | ReferenceObject> = {};
    for (const key in examples) {
      const example = examples[key];
      if (example instanceof ExampleShape) {
        if (noRef) {
          value[key] = example.toObject();
        } else {
          value[key] = example.ref();
        }
      } else {
        value[key] = example;
      }
    }
    super.setExamples(value);
    return this;
  }

  //@TODO: should extend a object that implements StandardJSONSchemaV1 instead of just unknown.
  // that way the typing will also ensure the documentation generation is consistent with the schema type.
  // 2 stones, 1 bird.
  setSchema<TSchema = unknown>(schema: TSchema): MediaTypeShape<TSchema>;
  setSchema<TSchema = unknown>(schema: SchemaShape<TSchema>, noRef?: boolean): MediaTypeShape<TSchema>;
  setSchema(schema: ReferenceObject | SchemaObject, noRef?: boolean): this;
  setSchema(schema: ReferenceObject | SchemaObject | SchemaShape<S>, noRef?: boolean): this {
    const value: ReferenceObject | SchemaObject =
      schema instanceof SchemaShape ? (noRef ? schema.toObject() : schema.ref()) : schema;
    super.setSchema(value);
    return this;
  }
}
