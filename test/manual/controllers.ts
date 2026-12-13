import {
  type SchemaController,
  createTypedRouter,
  type SchemaControllerFor,
  defineTypedController,
  StandardRouteTypeProvider,
  ResponseShape,
} from '@novice1/frame/routing';
import { z } from 'zod/v4';

const postSchemaController: SchemaController<
  unknown,
  { message: string; id: string },
  { message: string },
  {},
  Record<string, unknown>,
  unknown,
  { body: { message: string } }
> = (req) => {
  const {
    body: { message },
  } = req.validated();
  return { message, id: 'test' };
};

const postSchema = z.object({
  message: z.string(),
});

const postController: SchemaControllerFor<
  StandardRouteTypeProvider,
  { body: typeof postSchema },
  { message: string; id: string }
> = (req) => {
  const params = req.params;
  const body = req.body;
  const query = req.query;
  const {
    body: { message },
  } = req.validated();
  return { message, id: 'test' };
};

const { handler: postController2 } = defineTypedController<{ message: string; id: string }>()({
  handler: postController,
  schema: {
    body: postSchema,
  },
});

const router = createTypedRouter();
router.post(
  {
    path: '/post',
    schema: {
      body: postSchema,
    },
    responses: new ResponseShape()
      .addSchema('application/json', z.object({ message: z.string(), id: z.string() }))
      .setCode(200),
  },
  postController
);
