import { isUserSessionMiddleware, mySecurityShape, requiredScopesMiddleware } from '../../auth-code-oidc';
import {
  addMessage,
  deleteMessageById,
  getMessageById,
  getMessages,
  getMessagesWithSensitiveData,
  updateMessageById,
} from '../../data';
import { schemaShapeOverride } from '../shapes-helpers';
import { createTypeboxRouter, TypeBoxProvider } from './provider-typebox';
import { validationErrorResponse } from './responses-typebox';
import { HttpError } from '@novice1/frame/errors';
import {
  createTypedRouter,
  defineTypedController,
  createControllerDefiner,
  standardSchemaProvider,
  ResponseShape,
  SchemaShape,
  GroupResponseShape,
  ContextResponseShape,
} from '@novice1/frame/experimental';
import routing from '@novice1/routing';
import { Type } from 'typebox';
import Value from 'typebox/value';

const router = createTypeboxRouter();

/**
 * Schema for a single message in the response body.
 * This avoids including sensitive data in the response.
 */
const resBodyMessageSchema = Type.Object(
  {
    id: Type.String(),
    message: Type.String(),
  },
  { $id: 'MessageSchema' }
);

export const resBodyMessageSchemaShape = new SchemaShape('MessageSchema', resBodyMessageSchema);

export const messageResponseShape = new ResponseShape('MessageResponse')
  .setDescription('Single message response')
  .addSchema('application/json', resBodyMessageSchemaShape);

/**
 * Schema for the list of messages in the response body.
 * This ensures that each message in the list conforms to the single message schema.
 */
const resBodyListSchema = Type.Array(resBodyMessageSchema);

export const messageListResponseShape = new ResponseShape('MessageListResponse')
  .setDescription('List of messages response')
  .addSchema('application/json', new SchemaShape('MessageListSchema', resBodyListSchema), true);

const reqBodyMessageSchema = Type.Object({ message: Type.String() });

// Custom provider factory -> returns a definer
// optional provider, by default uses the standard schema provider
const defineController = createControllerDefiner<TypeBoxProvider>();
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
    options: { decode: true },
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
        query: Type.Object({
          search: Type.Optional(Type.String({ minLength: 2 })),
          force: Type.Optional(Type.Boolean({ description: 'Try to force getting sensitive data' })),
        }),
      },
      responses: new GroupResponseShape([new ContextResponseShape(messageListResponseShape).setCode(200)]),
    },
    async ({ method, originalUrl, validated }, res) => {
      const {
        query: { search, force },
      } = validated();
      const messages = force ? await getMessagesWithSensitiveData(search) : await getMessages(search);
      try {
        const decodedMessages = Value.Decode(resBodyListSchema, messages);
        res.json(decodedMessages);
      } catch (err) {
        throw new HttpError(`Response body validation failed at ${method.toUpperCase()} ${originalUrl}`);
      }
    }
  )
  .get(
    {
      path: '/messages/:id',
      name: 'Get a message',
      description: 'Retrieves a single message by ID',
      tags: ['Messages'],
      schema: {
        params: Type.Object({
          id: Type.String(),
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
        try {
          const decodedMessages = Value.Decode(resBodyMessageSchema, message);
          return decodedMessages;
        } catch (err) {
          throw new HttpError(`Response body validation failed at ${method.toUpperCase()} ${originalUrl}`);
        }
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
        params: Type.Object({
          id: Type.String(),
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
      params: Type.Object({
        id: Type.String(),
      }),
      body: Type.Object({
        message: Type.String({ minLength: 1 }),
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
      params: Type.Object({
        id: Type.String(),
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
