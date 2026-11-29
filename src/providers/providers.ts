import type { ValidatorKind } from '@novice1/controller/validator-helpers';
import type { StandardSchemaV1 } from '@standard-schema/spec';

//#region Response Type Providers

export interface ResponseTypeProvider {
  /**
   * The schema for the response body. Don't set it yourself, it will be inferred from the response type.
   */
  readonly schema: unknown;
  /**
   * The type of the response body as inferred from the schema.
   */
  readonly type: unknown;
}

export type ResolveSchema<P extends ResponseTypeProvider, S> = (P & { readonly schema: S })['type'];

export interface DefaultResponseTypeProvider extends ResponseTypeProvider {
  readonly type: unknown;
}

export interface StandardResponseTypeProvider extends ResponseTypeProvider {
  readonly type: this['schema'] extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<this['schema']> : unknown;
}

//#endregion Response Type Providers

//#region Route Type Providers (for ValidatorKind and Response Types)

export interface RouteTypeProvider extends ResponseTypeProvider, ValidatorKind {}

export interface DefaultRouteTypeProvider extends RouteTypeProvider {
  readonly type: unknown;
  readonly schemaBase: unknown;
  readonly options: unknown;
  readonly output: unknown;
}

export interface StandardRouteTypeProvider extends RouteTypeProvider {
  readonly type: this['schema'] extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<this['schema']> : unknown;
  readonly schemaBase: StandardSchemaV1;
  readonly options: StandardSchemaV1.Options;
  readonly output: this['input'] extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<this['input']> : unknown;
}

export const standardSchemaReqResProvider: StandardRouteTypeProvider = {} as StandardRouteTypeProvider;

//#endregion Route Type Providers (for ValidatorKind and Response Types)
