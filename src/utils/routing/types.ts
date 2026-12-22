import type { DefaultRouteTypeProvider, RouteTypeProvider } from './providers';
import type { GroupResponseShape } from './responses/GroupResponseShape';
import type { ResponseShape } from './responses/ResponseShape';
import type { InferRouteResponse } from './responses/helpers';
import type { Controller } from '@novice1/controller';
import type { Apply, RouteSchemaOf, ValidatorKind } from '@novice1/controller/validator-helpers';
import type { ErrorRequestHandler, RouteSettings } from '@novice1/routing';
import type routing from '@novice1/routing';
import type * as core from 'express-serve-static-core';
import type { ParsedQs } from 'qs';

export type ValidatedData<P extends ValidatorKind, S extends RouteSchemaOf<P>> = {
  [K in keyof S & keyof RouteSchemaOf<P> as NonNullable<S[K]> extends ValidatorKind['schemaBase'] ? K : never]: Apply<
    P,
    NonNullable<S[K]>
  >;
};

export interface SchemaController<
  P,
  ResBody,
  ReqBody,
  ReqQuery,
  Locals extends Record<string, unknown>,
  MetaResType,
  V,
> {
  (
    req: routing.Request<P, ResBody, ReqBody, ReqQuery, Locals, MetaResType> & { validated(): V }, //@TODO: maybe do validated?(): V
    res: core.Response<ResBody, Locals>,
    next: core.NextFunction
  ): ReturnType<Controller<P, ResBody, ReqBody, ReqQuery, Locals, MetaResType>>;
}

export type SchemaControllerFor<
  P extends ValidatorKind,
  Refs extends RouteSchemaOf<P>,
  ResBody = unknown,
  Locals extends Record<string, unknown> = Record<string, unknown>,
  MetaResType = unknown,
> = SchemaController<
  Refs extends { params: P['schemaBase'] } ? Apply<P, Refs['params']> : core.ParamsDictionary,
  ResBody,
  Refs extends { body: P['schemaBase'] } ? Apply<P, Refs['body']> : unknown,
  ParsedQs,
  Locals,
  MetaResType,
  ValidatedData<P, Refs>
>;

export interface DefineSchemaController<P extends RouteTypeProvider> {
  <ResBody = unknown, Locals extends Record<string, unknown> = Record<string, unknown>, MetaResType = unknown>(): <
    Refs extends RouteSchemaOf<P> = RouteSchemaOf<P>,
  >(config: {
    schema: Refs;
    handler: SchemaControllerFor<P, Refs, ResBody, Locals, MetaResType>;
  }) => {
    handler: SchemaControllerFor<P, Refs, ResBody, Locals, MetaResType>;
    schema: Refs;
  };
}

//#region Factory

type OutputOf<P extends ValidatorKind, S, K extends string, Fallback> = S extends { [P in K]: infer T }
  ? T extends P['schemaBase']
    ? Apply<P, T>
    : Fallback
  : Fallback;

type ToParsedQs<T> = T extends ParsedQs ? ParsedQs : { [K in keyof T]: ParsedQs[string] };

export type RouterMethod = 'all' | 'get' | 'post' | 'put' | 'delete' | 'patch' | 'options' | 'head';

export type SchemaMethodSettings<
  Path,
  P extends ValidatorKind,
  S extends RouteSchemaOf<P>,
  ResBody,
  Locals extends Record<string, unknown>,
  MetaResType,
> = RouteSettings<Path, unknown, ResBody, unknown, ParsedQs, Locals, MetaResType> & {
  schema: S;
  options?: P['options'] | undefined;
  onerror?: ErrorRequestHandler | undefined;
};

export type SchemaRouteSettings<
  Path,
  P extends ValidatorKind,
  S extends RouteSchemaOf<P>,
  ResBody,
  Locals extends Record<string, unknown>,
  MetaResType,
> = SchemaMethodSettings<Path, P, S, ResBody, Locals, MetaResType> & { method: RouterMethod };

export type SchemaHandlersFor<
  Path,
  P extends ValidatorKind,
  S extends RouteSchemaOf<P>,
  ResBody,
  Locals extends Record<string, unknown>,
  MetaResType,
> = SchemaController<
  OutputOf<P, S, 'params', Path extends string ? core.RouteParameters<Path> : core.ParamsDictionary>,
  ResBody,
  OutputOf<P, S, 'body', unknown>,
  ToParsedQs<OutputOf<P, S, 'query', ParsedQs>>,
  Locals,
  MetaResType,
  ValidatedData<P, S>
>[];

/**
 * Represents an object that can add schema-based routes to a router.
 * Provides the `route` method to define routes with request validation and type-safe handlers.
 */
export interface SchemaRouteAdder<P extends RouteTypeProvider, Locals extends Record<string, unknown>, Next> {
  route<
    Path extends string,
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaRouteSettings<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  route<
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaRouteSettings<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  all<
    Path extends string,
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  all<
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  head<
    Path extends string,
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  head<
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  get<
    Path extends string,
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  get<
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  post<
    Path extends string,
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  post<
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  put<
    Path extends string,
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  put<
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  delete<
    Path extends string,
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  delete<
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  patch<
    Path extends string,
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  patch<
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  options<
    Path extends string,
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<Path, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
  options<
    S extends RouteSchemaOf<P>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MetaResType extends GroupResponseShape<any> | ResponseShape<any>,
  >(
    settings: SchemaMethodSettings<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>,
    ...handlers: SchemaHandlersFor<core.PathParams, P, S, InferRouteResponse<P, MetaResType>, Locals, MetaResType>
  ): Next;
}

/**
 * Represents a router that supports schema-based route definitions.
 * Provides methods to define routes with request validation and type-safe handlers.
 */
export interface RouterWithSchema<P extends RouteTypeProvider = DefaultRouteTypeProvider> extends SchemaRouteAdder<
  P,
  Record<string, unknown>,
  RouterWithSchema<P>
> {
  /**
   * Returns an object that allows chaining route definitions with schema validation.
   * Use `.with<ResBody, Locals, MetaResType>()` to specify the types for the route handlers.
   *
   * - `ResBody`: The type of the response body returned by the route handler.
   * - `Locals`: The type of the `res.locals` object available in the route handler.
   * - `MetaResType`: Usually not specified by the user. If you dont know what it is, you don't need it.
   *
   * #### Example usage:
   * ```ts
   * const routerWithSchema = createWithSchema(myRouter);
   *
   * routerWithSchema
   *   .with<{ ok: boolean }>()
   *   .route(
   *     {
   *       path: '/example',
   *       method: 'post',
   *       schema: { body: myBodySchema }
   *     },
   *     (req) => {
   *       return { ok: true };
   *     }
   *   );
   * ```
   */
  with<Locals extends Record<string, unknown> = Record<string, unknown>>(): SchemaRouteAdder<
    P,
    Locals,
    RouterWithSchema<P>
  >;

  /**
   * Returns the underlying router instance used by the schema-enabled router.
   */
  getRouter(): routing.IRouter;
}

//#endregion Factory
