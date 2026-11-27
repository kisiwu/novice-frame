import type { StandardSchemaV1 } from '@standard-schema/spec';

export interface SchemaTypeProvider {
  readonly schema: unknown;
  readonly type: unknown;
}

export type ResolveSchema<P extends SchemaTypeProvider, S> = (P & { readonly schema: S })['type'];

export interface DefaultTypeProvider extends SchemaTypeProvider {
  readonly type: unknown;
}

export interface StandardSchemaProvider extends SchemaTypeProvider {
  readonly type: this['schema'] extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<this['schema']> : unknown;
}
