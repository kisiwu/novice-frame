import { HTTP_ERRORS } from '@novice1/frame/errors';
import { createCustomRouter, type RouteTypeProvider } from '@novice1/frame/experimental';
import type routing from '@novice1/routing';
import { validatorTypebox, ValidatorTypeboxOptions } from '@novice1/validator-typebox';
import { type Static, type TSchema } from 'typebox';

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

export function createTypeboxRouter(options?: { router?: routing.IRouter }) {
  const schemaKey = 'schema'; // The key in the request object where the schema is stored
  return createCustomRouter<TypeBoxProvider>({
    optionsKey: 'validatorTypeboxOptions',
    schemaKey: schemaKey,
    router: options?.router,
    validator: validatorTypebox(
      {
        decode: true,
      },
      (err, req, res) => {
        return res
          .status(400)
          .json({ details: err.errors, error: 'The request was invalid.', label: HTTP_ERRORS[400] });
      },
      schemaKey
    ),
  });
}
