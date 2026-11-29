import type {
  DefaultTypeReqResProvider,
  SchemaTypeReqResProvider,
  StandardSchemaReqResProvider,
} from '../../providers/providers';
import type {
  DefineSchemaController,
  RouterWithSchema,
  SchemaControllerFor,
  SchemaMethodSettings,
  SchemaRouteSettings,
} from './types';
import { controller } from '@novice1/controller';
import type { RouteSchemaOf } from '@novice1/controller/validator-helpers';
import { standardValidator } from '@novice1/frame/experimental';
import type { IRouter, RequestHandler } from '@novice1/routing';
import routing from '@novice1/routing';

/**
 * This allows you to separate the controller logic from the route definition,
 * making it easier to reuse and test controllers independently.
 *
 * It uses standard schema to define the request.
 *
 * @example
 * const { handler: getUser, schema: getUserSchema } = defineTypedController()({
 *   schema: { params: z.object({ id: z.string() }) },
 *   handler: async (req, res) => {
 *     const { id } = req.params;
 *     res.send({ id });
 *   }
 * });
 *
 */
export function defineTypedController<
  ResBody = unknown,
  Locals extends Record<string, unknown> = Record<string, unknown>,
  MetaResType = unknown,
>() {
  return function <
    Refs extends RouteSchemaOf<StandardSchemaReqResProvider> = RouteSchemaOf<StandardSchemaReqResProvider>,
  >(config: {
    schema: Refs;
    handler: SchemaControllerFor<StandardSchemaReqResProvider, Refs, ResBody, Locals, MetaResType>;
  }): { handler: SchemaControllerFor<StandardSchemaReqResProvider, Refs, ResBody, Locals, MetaResType>; schema: Refs } {
    return { handler: config.handler, schema: config.schema };
  };
}

export const standardSchemaProvider: StandardSchemaReqResProvider = {} as StandardSchemaReqResProvider;

//#region Factory

const methods = ['all', 'head', 'get', 'post', 'put', 'delete', 'patch', 'options'] as const;

export interface CreateCustomRouterOptions<P extends SchemaTypeReqResProvider> {
  /**
   * The underlying router instance to wrap.
   * Defaults to a new router instance if not provided.
   */
  router?: IRouter;
  /**
   * The schema provider used for validating requests.
   */
  provider?: P;
  /**
   * The request handler used for validating requests.
   * Defaults to undefined.
   */
  validator?: routing.RequestHandler;
  /**
   * The key used to store the schema in the route settings.
   * Defaults to 'customSchema'.
   */
  schemaKey?: string;
  /**
   * The key used to store the validator options in the route settings.
   * Defaults to 'customValidatorOptions'.
   */
  optionsKey?: string;
}

/**
 * Creates a wrapper around the given router that allows defining routes with schema validation.
 * The returned wrapper provides a `.route()` method for defining routes with schema validation,
 * a `.with()` method for chaining route definitions, and a `.getRouter()` method to retrieve the original router.
 *
 * Example usage:
 * ```ts
 * myRouter.setValidators(standardValidator);
 * const routerWithSchema = createCustomRouter({ router: myRouter, provider: standardSchemaProvider, validator: standardValidator });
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
export function createCustomRouter<P extends SchemaTypeReqResProvider = DefaultTypeReqResProvider>(
  options?: CreateCustomRouterOptions<P>
): RouterWithSchema<P> {
  const router = options?.router ?? routing();
  const validator = options?.validator;
  const schemaKey = options?.schemaKey ?? 'customSchema';
  const optionsKey = options?.optionsKey ?? 'customValidatorOptions';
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
          parameters: { ...parameters, [schemaKey]: schema, [optionsKey]: options, onerror },
        },
        ...(handlers as RequestHandler[]).map((h) => controller(h))
      );
      if (validator) {
        router.setValidatorsIfNone(validator);
      }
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
  return wrapper as RouterWithSchema<P>;
}

/**
 * Creates a wrapper around the given router that allows defining routes with schema validation.
 * The returned wrapper provides a `.route()` method for defining routes with schema validation,
 * a `.with()` method for chaining route definitions, and a `.getRouter()` method to retrieve the original router.
 *
 * @example
 * ```ts
 * const router = createTypedRouter(myRouter);
 *
 * router.route(
 *   {
 *     path: '/example',
 *     method: 'post',
 *     schema: { body: myBodySchema }
 *   },
 *   myHandler
 * );
 *
 * const originalRouter = router.getRouter();
 * ```
 *
 * @param router
 * @returns
 */
export function createTypedRouter(options?: { router?: IRouter }): RouterWithSchema<StandardSchemaReqResProvider> {
  const router = options?.router ?? routing();
  return createCustomRouter<StandardSchemaReqResProvider>({
    router,
    validator: standardValidator,
    schemaKey: 'standardSchema',
    optionsKey: 'standardValidatorOptions',
  });
}

/**
 * Creates a typed `defineTypedController` function using a TypeScript generic type provider.
 *
 * Ideal for TypeScript projects where you want to bind a schema provider at the type level
 * without passing a runtime provider object.
 *
 * @template P - The schema type provider (e.g., `StandardSchemaReqResProvider`).
 * @returns A `defineTypedController` function configured with the specified schema type inference.
 *
 * @example
 * ```ts
 * import { z } from 'zod/v4';
 * import { createControllerDefiner, type StandardSchemaReqResProvider } from '@novice1/frame/experimental';
 *
 * const defineTypedController = createControllerDefiner<StandardSchemaReqResProvider>();
 *
 * const { handler: getUser, schema: getUserSchema } = defineTypedController()({
 *   schema: { params: z.object({ id: z.string() }) },
 *   handler: ({ params }) => ({ id: params.id }),
 * });
 * ```
 */
export function createControllerDefiner<
  P extends SchemaTypeReqResProvider = StandardSchemaReqResProvider,
>(): DefineSchemaController<P>;
export function createControllerDefiner<P extends SchemaTypeReqResProvider>(provider: P): DefineSchemaController<P>;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function createControllerDefiner<P extends SchemaTypeReqResProvider>(_provider?: P): DefineSchemaController<P> {
  return defineTypedController as DefineSchemaController<P>;
}

//#endregion Factory
