import type { ValidatorKind } from '@novice1/controller/validator-helpers';
import type { SchemaTypeProvider } from '@novice1/frame/experimental';
import type { StandardSchemaV1 } from '@standard-schema/spec';

export interface SchemaTypeFullProvider extends SchemaTypeProvider, ValidatorKind {}

export interface DefaultTypeFullProvider extends SchemaTypeFullProvider {
  readonly type: unknown;
  readonly schemaBase: unknown;
  readonly options: unknown;
  readonly output: unknown;
}

export interface StandardSchemaFullProvider extends SchemaTypeFullProvider {
  readonly type: this['schema'] extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<this['schema']> : unknown;
  readonly schemaBase: StandardSchemaV1;
  readonly options: StandardSchemaV1.Options;
  readonly output: this['input'] extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<this['input']> : unknown;
}

export const standardSchemaFullProvider: StandardSchemaFullProvider = {} as StandardSchemaFullProvider;
