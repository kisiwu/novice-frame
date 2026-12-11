import { HTTP_ERRORS } from '@novice1/frame/errors';
import {
  createCustomRouter,
  type RouteTypeProvider,
  createCustomValidator,
  createControllerDefiner,
  ValidationError,
} from '@novice1/frame/experimental';
import type routing from '@novice1/routing';
import { validatorTypebox, ValidatorTypeboxOptions } from '@novice1/validator-typebox';
import { Type, type Static, type TSchema } from 'typebox';
import { Compile } from 'typebox/compile';

export interface TypeBoxProvider extends RouteTypeProvider {
  /**
   * The type of the response body as inferred from the schema.
   */
  readonly type: this['schema'] extends TSchema ? Static<this['schema']> : unknown;
  /**
   * The base schema for the route input (request client data).
   */
  readonly schemaBase: TSchema;
  /**
   * The schema for the route input (request client data).
   */
  readonly output: this['input'] extends TSchema ? Static<this['input']> : unknown;

  readonly options: ValidatorTypeboxOptions;
}

const customValidator = createCustomValidator<TSchema>({
  handler: (ctx, req, res, next) => {
    // only validate if a schema is provided
    if (!ctx.schema) {
      return next();
    }

    // client input data to be validated against the schema
    const inputs = {
      body: req.body,
      query: req.query,
      params: req.params,
      headers: req.headers,
      cookies: req.cookies,
      files: (req as routing.Request & { files?: unknown }).files,
    } as Type.TProperties;

    // only validate if the schema has properties defined
    if (Object.keys(ctx.schema).length > 0) {
      ctx.setValidated({});
      return next();
    }

    // compile the schema and validate the inputs against it
    const C = Compile(Type.Object(ctx.schema));
    const errors = [...C.Errors(inputs)];
    if (errors.length > 0) {
      // if there are validation errors, handle them
      return ctx.handleError(new ValidationError('Validation failed.', errors));
    }

    // set the validated inputs after successful validation
    ctx.setValidated(inputs);

    // proceed to the next middleware after validation
    return next();
  },
});

export function createTypeboxRouter(options?: { router?: routing.IRouter }) {
  const schemaKey = 'schema'; // The key in the request object where the schema is stored
  return createCustomRouter<TypeBoxProvider>({
    optionsKey: 'validatorTypeboxOptions',
    schemaKey: schemaKey,
    router: options?.router,
    validator: customValidator /*validatorTypebox(
      {
        decode: true,
      },
      (err, req, res) => {
        return res
          .status(400)
          .json({ details: err.errors, error: 'The request was invalid.', label: HTTP_ERRORS[400] });
      },
      schemaKey
    )*/,
  });
}
