import type { SchemaTypeFullProvider, StandardSchemaFullProvider } from './provider';
import type {
  DefineSchemaController,
  RouterWithSchema,
  SchemaControllerFor,
  SchemaMethodSettings,
  SchemaRouteSettings,
} from './types';
import { controller } from '@novice1/controller';
import type { RouteSchemaOf } from '@novice1/controller/validator-helpers';
import type { IRouter, RequestHandler } from '@novice1/routing';
import routing from '@novice1/routing';

/**
 * This allows you to separate the controller logic from the route definition, making it easier to reuse and test controllers independently.
 */
export function defineSchemaController<
  ResBody = unknown,
  Locals extends Record<string, unknown> = Record<string, unknown>,
  MetaResType = unknown,
>() {
  return function <
    Refs extends RouteSchemaOf<StandardSchemaFullProvider> = RouteSchemaOf<StandardSchemaFullProvider>,
  >(config: {
    schema: Refs;
    handler: SchemaControllerFor<StandardSchemaFullProvider, Refs, ResBody, Locals, MetaResType>;
  }): { handler: SchemaControllerFor<StandardSchemaFullProvider, Refs, ResBody, Locals, MetaResType>; schema: Refs } {
    return { handler: config.handler, schema: config.schema };
  };
}

export const standardSchemaProvider: StandardSchemaFullProvider = {} as StandardSchemaFullProvider;

//#region Factory

const methods = ['all', 'head', 'get', 'post', 'put', 'delete', 'patch', 'options'] as const;

export interface CreateWithSchemaOptions<P extends SchemaTypeFullProvider = StandardSchemaFullProvider> {
  router?: IRouter;
  provider?: P;
}

/**
 * Creates a wrapper around the given router that allows defining routes with schema validation.
 * The returned wrapper provides a `.route()` method for defining routes with schema validation,
 * a `.with()` method for chaining route definitions, and a `.getRouter()` method to retrieve the original router.
 *
 * Example usage:
 * ```ts
 * const routerWithSchema = createWithSchema(myRouter);
 *
 * routerWithSchema.route(
 *   {
 *     path: '/example',
 *     method: 'post',
 *     schema: { body: myBodySchema }
 *   },
 *   myHandler
 * );
 *
 * const originalRouter = routerWithSchema.getRouter();
 * ```
 *
 * @param router
 * @returns
 */
export function createWithSchema<P extends SchemaTypeFullProvider = StandardSchemaFullProvider>(
  options?: CreateWithSchemaOptions<P>
): RouterWithSchema<P> {
  const router = options?.router ?? routing();
  const adder = {
    route(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      settings: SchemaRouteSettings<any, any, any, any, any, any>,
      ...handlers: unknown[]
    ) {
      const { method, schema, options, onerror, parameters, ...rest } = settings;
      router[method](
        {
          ...rest,
          parameters: { ...parameters, standardSchema: schema, standardValidatorOptions: options, onerror },
        },
        ...(handlers as RequestHandler[]).map((h) => controller(h))
      );
      //router.setValidatorsIfNone(standardValidator);
      return wrapper;
    },
    ...Object.fromEntries(
      methods.map((m) => [
        m,
        (
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          settings: SchemaMethodSettings<any, any, any, any, any, any>,
          ...handlers: unknown[]
        ) => wrapper.route({ ...settings, method: m }, ...handlers),
      ])
    ),
  };
  const wrapper = {
    ...adder,
    with: () => ({ ...adder }),
    getRouter: () => router,
  };
  return wrapper as unknown as RouterWithSchema<P>;
}

/**
 * Creates a typed `defineSchemaController` function using a TypeScript generic type provider.
 *
 * Ideal for TypeScript projects where you want to bind a schema provider at the type level
 * without passing a runtime provider object.
 *
 * @template P - The schema type provider (e.g., `StandardSchemaFullProvider`).
 * @returns A `defineSchemaController` function configured with the specified schema type inference.
 *
 * @example
 * ```ts
 * import { z } from 'zod/v4';
 * import { createSchemaController, type StandardSchemaFullProvider } from 'your-package';
 *
 * const defineSchemaController = createSchemaController<StandardSchemaFullProvider>();
 *
 * const getUser = defineSchemaController({
 *   params: z.object({ id: z.string() }),
 *   handler: ({ params }) => ({ id: params.id }),
 * });
 * ```
 */
export function createSchemaController<
  P extends SchemaTypeFullProvider = StandardSchemaFullProvider,
>(): DefineSchemaController<P>;
export function createSchemaController<P extends SchemaTypeFullProvider>(provider: P): DefineSchemaController<P>;
export function createSchemaController<P extends SchemaTypeFullProvider>(_provider?: P): DefineSchemaController<P> {
  return defineSchemaController as DefineSchemaController<P>;
}

//#endregion Factory
