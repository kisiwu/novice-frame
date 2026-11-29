import { HTTP_ERRORS } from '@novice1/frame/errors';
import { createCustomRouter, type SchemaTypeReqResProvider } from '@novice1/frame/experimental';
import type routing from '@novice1/routing';
import { validatorTypebox } from '@novice1/validator-typebox';
import { Type, type Static, type TSchema } from 'typebox';

export interface TypeBoxProvider extends SchemaTypeReqResProvider {
  readonly type: this['schema'] extends TSchema ? Static<this['schema']> : unknown;
  readonly schemaBase: TSchema;
  readonly output: this['input'] extends TSchema ? Static<this['input']> : unknown;
}

export function createTypeboxRouter(options?: { router?: routing.IRouter }) {
  return createCustomRouter<TypeBoxProvider>({
    optionsKey: 'schema',
    schemaKey: 'schema',
    router: options?.router,
    validator: validatorTypebox(
      {
        decode: true,
      },
      (err, req, res) => {
        return res
          .status(400)
          .json({ details: err.issues, error: 'The request was invalid.', label: HTTP_ERRORS[400] });
      }
    ),
  });
}
