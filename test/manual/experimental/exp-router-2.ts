import { isUserSessionMiddleware, mySecurityShape, requiredScopesMiddleware } from '../auth-code-oidc';
import {
  addMessage,
  deleteMessageById,
  getMessageById,
  getMessages,
  getMessagesWithSensitiveData,
  updateMessageById,
} from '../data';
import { validationErrorResponse } from './responses';
import { schemaShapeOverride } from './shapes-helpers';
import {
  createTypedRouter,
  defineTypedController,
  createControllerDefiner,
  standardSchemaProvider,
} from './typed-routing-2/routing';
import { HttpError } from '@novice1/frame/errors';
import { ResponseShape, SchemaShape, GroupResponseShape, ContextResponseShape } from '@novice1/frame/experimental';
import routing from '@novice1/routing';
import { z } from 'zod/v4';

const router = createTypedRouter();

/**
 * Schema for a single message in the response body.
 * This avoids including sensitive data in the response.
 */
const resBodyMessageSchema = z
  .object({
    id: z.string(),
    message: z.string(),
  })
  .strict()
  .meta({ id: 'MessageSchema' });

export const resBodyMessageSchemaShape = new SchemaShape('MessageSchema', resBodyMessageSchema, {
  override: schemaShapeOverride,
});

export const messageResponseShape = new ResponseShape('MessageResponse')
  .setDescription('Single message response')
  .addSchema('application/json', resBodyMessageSchemaShape);

/**
 * Schema for the list of messages in the response body.
 * This ensures that each message in the list conforms to the single message schema.
 */
const resBodyListSchema = z.array(resBodyMessageSchema);

export const messageListResponseShape = new ResponseShape('MessageListResponse')
  .setDescription('List of messages response')
  .addSchema(
    'application/json',
    new SchemaShape('MessageListSchema', resBodyListSchema, {
      override: schemaShapeOverride,
    }),
    true
  );

const reqBodyMessageSchema = z.object({ message: z.string() });

// 1. Define standalone controller (Standard Schema default)
const { handler: postController } = defineTypedController<{ id: string; message: string }>()({
  schema: {
    body: reqBodyMessageSchema,
  },
  handler: (req) => {
    const {
      body: { message },
    } = req.validated();
    console.log('postController:', message);
    return addMessage(message);
  },
});

// 2. Custom provider factory -> returns a definer
// optional provider, by default uses the standard schema provider
const defineController = createControllerDefiner(standardSchemaProvider);
const { handler: postController2 } = defineController<{ id: string; message: string }>()({
  schema: { body: reqBodyMessageSchema },
  handler: (req) => {
    const {
      body: { message },
    } = req.validated();
    console.log('postController2:', message);
    return addMessage(message);
  },
});

router.post(
  {
    path: '/messages',
    name: 'Post a message',
    description: 'Posts a new message',
    tags: ['Messages'],
    auth: true,
    parameters: {
      security: mySecurityShape.toOpenAPISecurity(['write']),
      story: `### The Post Message Endpoint
  This endpoint allows you to post a new message.
  
  The request body must include a "message" field of type string.
        `,
    },
    schema: {
      body: reqBodyMessageSchema,
    },
    onerror: (err, _req, res, _next) => {
      return res.status(400).json(err);
    },
    responses: new GroupResponseShape([
      new ContextResponseShape(messageResponseShape).setCode(200),
      /*
      new ResponseShape()
        .setDescription('Post request successful')
        .addSchema('application/json', new SchemaShape('PostMessageResponse', resBodyMessageSchema), true)
        .setCode(200),
        */
      new ContextResponseShape(validationErrorResponse).setCode(400),
    ]),
  },
  isUserSessionMiddleware,
  requiredScopesMiddleware(['write']),

  async (req) => {
    const {
      body: { message },
    } = req.validated();
    const value = await addMessage(message);
    return value;
  }
  //postController // controller can be defined somewhere else, and generic types must be specified correctly to match the request and response schemas
);

router
  .get(
    {
      path: '/messages',
      name: 'List messages',
      description: 'Retrieves all messages',
      tags: ['Messages'],
      schema: {
        query: z.object({
          search: z.string().min(2).optional(),
          force: z.preprocess(
            (x: unknown) => (typeof x === 'string' && x.toLocaleLowerCase() === 'true' ? true : false),
            z.boolean().meta({ description: 'Try to force getting sensitive data' }).optional()
          ),
        }),
      },
      responses: new GroupResponseShape([new ContextResponseShape(messageListResponseShape).setCode(200)]),
    },
    async ({ method, originalUrl, validated }, res) => {
      const {
        query: { search, force },
      } = validated();
      const messages = force ? await getMessagesWithSensitiveData(search) : await getMessages(search);
      const ok = resBodyListSchema.validate(messages);
      if (ok) {
        res.json(messages);
        return;
      }
      throw new HttpError(`Response body validation failed at ${method.toUpperCase()} ${originalUrl}`);
    }
  )
  .get(
    {
      path: '/messages/:id',
      name: 'Get a message',
      description: 'Retrieves a single message by ID',
      tags: ['Messages'],
      schema: {
        params: z.object({
          id: z.string(),
        }),
      },
      responses: new GroupResponseShape([new ContextResponseShape(messageResponseShape).setCode(200)]),
      /*new ResponseShape()
        .setDescription('Get request successful')
        .addSchema('application/json', resBodyMessageSchemaShape)
        .setCode(200),
        */
    },
    async ({ method, originalUrl, params: { id } }) => {
      const message = await getMessageById(id);
      if (message) {
        const ok = resBodyMessageSchema.validate(message);
        if (!ok) {
          throw new HttpError(`Response body validation failed at ${method.toUpperCase()} ${originalUrl}`);
        }
        return message;
      }
      throw new HttpError('Message not found', 404);
    }
  )
  .get(
    {
      path: '/messages/:id/comments',
      name: 'Get comments for a message',
      description: 'Retrieves all comments for a single message by ID',
      tags: ['Messages'],
      auth: true,
      parameters: {
        security: mySecurityShape.toOpenAPISecurity(['read']),
      },
      schema: {
        params: z.object({
          id: z.string(),
        }),
      },
    },
    isUserSessionMiddleware,
    requiredScopesMiddleware(['read']),
    () => {
      throw new HttpError('Not implemented', 501);
    }
  );

router.with().put(
  {
    path: '/messages/:id',
    name: 'Update a message',
    description: 'Updates a single message by ID',
    tags: ['Messages'],
    auth: true,
    parameters: {
      security: mySecurityShape.toOpenAPISecurity(['write']),
    },
    schema: {
      params: z.object({
        id: z.string(),
      }),
      body: z.object({
        message: z.string().min(1),
      }),
    },
    responses: new ContextResponseShape(messageResponseShape).setCode(200),
    /*new ResponseShape()
      .setDescription('Update request successful')
      .addSchema('application/json', new SchemaShape('ResBodyMessage', resBodyMessageSchema))
      .setCode(200),
      */
  },
  isUserSessionMiddleware,
  requiredScopesMiddleware(['write']),
  async ({ params: { id }, validated }) => {
    const {
      body: { message },
    } = validated();
    const updated = await updateMessageById(id, message);
    if (updated) {
      return { id, message };
    }
    throw new HttpError('Message not found', 404);
  }
);

router.delete(
  {
    path: '/messages/:id',
    name: 'Delete a message',
    description: 'Deletes a single message by ID',
    tags: ['Messages'],
    auth: true,
    parameters: {
      security: mySecurityShape.toOpenAPISecurity(['write']),
    },
    schema: {
      params: z.object({
        id: z.string(),
      }),
    },
    responses: new ResponseShape()
      .setDescription('Delete request successful')
      .addSchema('application/json', {})
      .setCode(200),
  },
  isUserSessionMiddleware,
  requiredScopesMiddleware(['write']),
  async ({ params: { id } }) => {
    const deleted = await deleteMessageById(id);
    if (deleted) {
      return { id };
    }
    throw new HttpError('Message not found', 404);
  }
);

export default routing().use('/api/v2', router.getRouter());
