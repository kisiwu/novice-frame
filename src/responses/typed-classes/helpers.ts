import type { ResolveSchema, ResponseTypeProvider } from '../../providers/providers';
import type { ContextResponseShape } from './ContextResponseShape';
import type { GroupResponseShape } from './GroupResponseShape';
import type { ResponseShape } from './ResponseShape';

// Type helpers to unwrap ResponseShape, ContextResponseShape, or GroupResponseShape
export type ExtractFromResponse<P extends ResponseTypeProvider, TRes> =
  TRes extends ResponseShape<infer TSchemaMap>
    ? keyof TSchemaMap extends never
      ? void
      : { [K in keyof TSchemaMap]: ResolveSchema<P, TSchemaMap[K]> }[keyof TSchemaMap]
    : never;

export type ExtractFromContext<P extends ResponseTypeProvider, TCtx> =
  TCtx extends ContextResponseShape<infer TRes>
    ? ExtractFromResponse<P, TRes>
    : TCtx extends ResponseShape<object>
      ? ExtractFromResponse<P, TCtx>
      : never;

// Supports passing either a GroupResponseShape OR a standalone ResponseShape
export type InferRouteResponse<P extends ResponseTypeProvider, TInput> =
  TInput extends GroupResponseShape<infer TContexts>
    ? TContexts extends readonly []
      ? void
      : ExtractFromContext<P, TContexts[number]>
    : // eslint-disable-next-line @typescript-eslint/no-explicit-any
      TInput extends ResponseShape<any>
      ? ExtractFromResponse<P, TInput>
      : unknown;
