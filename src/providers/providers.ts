import type { ValidatorKind } from '@novice1/controller/validator-helpers';
import type { StandardSchemaV1 } from '@standard-schema/spec';

//#region Schema Type Providers (for Responses)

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

//#endregion Schema Type Providers (for Responses)

//#region Schema Type ReqRes Providers (for Requests and Responses)

export interface SchemaTypeReqResProvider extends SchemaTypeProvider, ValidatorKind {}

export interface DefaultTypeReqResProvider extends SchemaTypeReqResProvider {
  readonly type: unknown;
  readonly schemaBase: unknown;
  readonly options: unknown;
  readonly output: unknown;
}

export interface StandardSchemaReqResProvider extends SchemaTypeReqResProvider {
  readonly type: this['schema'] extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<this['schema']> : unknown;
  readonly schemaBase: StandardSchemaV1;
  readonly options: StandardSchemaV1.Options;
  readonly output: this['input'] extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<this['input']> : unknown;
}

export const standardSchemaReqResProvider: StandardSchemaReqResProvider = {} as StandardSchemaReqResProvider;

//#endregion Schema Type ReqRes Providers (for Requests and Responses)
