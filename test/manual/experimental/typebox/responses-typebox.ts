import { type ResponseTypeProvider, ResponseShape, MediaTypeShape, SchemaShape } from '@novice1/frame/experimental';
import { Type, type Static, type TSchema } from 'typebox';
import { z } from 'zod/v4';
import type { $ZodType } from 'zod/v4/core';

export interface ZodProvider extends ResponseTypeProvider {
  readonly type: this['schema'] extends $ZodType ? z.infer<this['schema']> : unknown;
}

export const zodProvider: ZodProvider = {} as ZodProvider;

export const validationErrorSchema = new SchemaShape(
  'ValidationError',
  z.object({
    issues: z.array(
      z.object({
        expected: z.string(),
        code: z.string(),
        path: z.array(z.string()),
        message: z.string(),
      })
    ),
    name: z.string().meta({ description: 'Name of the error' }).default('ValidationError'),
  })
);

export const validationErrorResponse = new ResponseShape('ValidationError')
  .setDescription('Bad request: Validation error')
  .addMediaType('application/json', new MediaTypeShape({ schema: validationErrorSchema }));
