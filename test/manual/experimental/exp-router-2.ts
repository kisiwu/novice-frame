import { isUserSessionMiddleware, mySecurityShape, requiredScopesMiddleware } from '../auth-code-oidc';
import { addMessage, getMessages, getMessagesWithSensitiveData } from '../data';
import { validationErrorResponse } from './responses';
import { createWithSchema } from './typed-routing-2/routing';
import { HttpError } from '@novice1/frame/errors';
import { ResponseShape, SchemaShape, GroupResponseShape, ContextResponseShape } from '@novice1/frame/experimental';
import { z } from 'zod/v4';

const router = createWithSchema();

/**
 * Schema for a single message in the response body.
 * This avoids including sensitive data in the response.
 */
const resBodyMessageSchema = z
  .object({
    id: z.string(),
    message: z.string(),
  })
  .strict();

/**
 * Schema for the list of messages in the response body.
 * This ensures that each message in the list conforms to the single message schema.
 */
const resBodyListSchema = z.array(resBodyMessageSchema);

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
      body: z.object({
        message: z.string(),
      }),
    },
    onerror: (err, _req, res, _next) => {
      return res.status(400).json(err);
    },
    responses: new GroupResponseShape([
      new ResponseShape()
        .setDescription('Post request successful')
        .addSchema('application/json', new SchemaShape('PostMessageResponse', resBodyMessageSchema), true)
        /*
            .addMediaType(
              'application/json',
              new MediaTypeShape().setSchema(new SchemaShape('PostMessageResponse', resBodyMessageSchema), true) // a way to avoid using references in the schema
            )
            */
        .setCode(200),
      new ContextResponseShape(validationErrorResponse).setCode(400),
    ]),
  },
  isUserSessionMiddleware,
  requiredScopesMiddleware(['write']),
  async (req, res) => {
    const {
      body: { message },
    } = req.validated();
    const value = await addMessage(message);
    return value;
  }
);

console.log(
  z
    .preprocess(
      (x: unknown) => (typeof x === 'string' && x.toLocaleLowerCase() === 'true' ? true : false),
      z.boolean().meta({ description: 'Try to force getting sensitive data' }).optional()
    )
    .toJSONSchema()
);

router.get(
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
    responses: new ResponseShape()
      .setDescription('Get request successful')
      .addSchema('application/json', resBodyListSchema)
      .setCode(200),
  },
  async ({ method, originalUrl, validated }) => {
    const {
      query: { search, force },
    } = validated();
    const messages = force ? await getMessagesWithSensitiveData(search) : await getMessages(search);
    const ok = resBodyListSchema.validate(messages);
    if (ok) {
      return messages;
    }
    throw new HttpError(`Response body validation failed at ${method.toUpperCase()} ${originalUrl}`);
  }
);
