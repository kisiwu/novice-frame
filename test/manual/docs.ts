import { messageListResponseShape, messageResponseShape, resBodyMessageSchemaShape } from './experimental/exp-router-2';
import { validationErrorResponse, validationErrorSchema } from './experimental/responses';
import { OpenAPIZodHelper, PostmanZodHelper } from '@novice1/api-doc-zod-helper';
import { DocsShape } from '@novice1/frame/docs';
import { GroupResponseShape } from '@novice1/frame/experimental';
import routing from '@novice1/routing';
import { apiReference } from '@scalar/express-api-reference';

export const scalarRouter = routing().use(
  '/docs/scalar',
  apiReference({
    url: '/docs/schema',
    theme: 'halloween',
    showSidebar: true,
    showDeveloperTools: 'never',
    showDefaultClientsWithSdkInstallation: false,
    pathRouting: {
      basePath: '/docs/scalar',
    },
  })
);

export const config = new DocsShape()
  .setPath('/docs')
  .setHost({
    url: 'http://localhost:3000',
  })
  .setPostmanOptions({
    helperClass: PostmanZodHelper,
    helperSchemaProperty: 'standardSchema',
  })
  .setOpenAPIOptions({
    helperClass: OpenAPIZodHelper,
    helperSchemaProperty: 'standardSchema',
    version: '3.1.1',
  })
  .setSchemas([validationErrorSchema, resBodyMessageSchemaShape])
  .setResponses(new GroupResponseShape([validationErrorResponse, messageResponseShape, messageListResponseShape]))
  .setRedocOptions({
    // works out of the box with Redoc
    enabled: true,
  })
  .setSwaggerUIOptions({
    // need to install swagger-ui-express and @types/swagger-ui-express for it to work
    enabled: true,
    customJs: ['/docs/_resources/swagger-custom.js'],
    customCss: `
          /* Hide the Authorize / Login / Logout action buttons inside the modal */
          .swagger-ui .auth-container .auth-btn-wrapper .authorize,
          .swagger-ui .auth-container .auth-btn-wrapper button[type="submit"] {
            display: none !important;
          }
        
          /* Optional: Hide input fields (API key / username / password) if you only want to show scheme docs */
          .swagger-ui .auth-container input[type="text"],
          .swagger-ui .auth-container input[type="password"] {
            display: none !important;
          }
                `,
    swaggerOptions: {
      supportedSubmitMethods: [], // Disable all submit methods
    },
  });
