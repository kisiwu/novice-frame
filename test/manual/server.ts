import { mySecurityShape } from './auth-code-oidc';
import { config, scalarRouter } from './docs';
//import router from './router';
import router from './experimental/exp-router-2';
import { Frame } from '@novice1/frame';
import { HttpError, HTTP_ERRORS } from '@novice1/frame/errors';
import { createStandardValidator } from '@novice1/frame/routing';
import { createBodyParserOptions } from '@novice1/frame/security';
import { AddressInfo } from 'node:net';

// Override the default validator for the router.
// It can be called before or after defining routes.
// Useful to define default options and error handling for request validation.
// It can still be overridden for specific routes if needed (onerror, options).
router.setValidators(
  createStandardValidator({}, (err, req, res) => {
    return res.status(400).json({ details: err.issues, error: 'The request was invalid.', label: HTTP_ERRORS[400] });
  })
);

const app = new Frame({
  framework: {
    bodyParser: {
      ...createBodyParserOptions(),
    },
    middlewares: [mySecurityShape.middlewares()],
  },
  routers: [scalarRouter, router],
  docs: config,
  security: mySecurityShape,
});

app.get({ path: '/docs/_resources/swagger-custom.js', parameters: { undoc: true } }, (_, res) => {
  return res.header('Content-Type', 'application/javascript').send(`
      setTimeout(() => {
        if (document.documentElement.classList.contains("dark-mode")) { document.documentElement.classList.remove("dark-mode"); }
      }, 10);
    `);
});

app.get(
  {
    path: '/',
    name: 'Homepage',
    description: 'API homepage',
    tags: 'Index',
  },
  (_, res) => {
    return res.header('Content-Type', 'text/html').send(`
      <html>
        <head>
          <title>API Homepage</title>
        </head>
        <body>
          <a href="/docs" target="_blank">Swagger UI ↗</a>
          <br />
          <br />
          <a href="/docs/redoc" target="_blank">Redoc ↗</a>
          <br />
          <br />
          <a href="/docs/scalar" target="_blank">Scalar ↗</a>
          <br />
          <br />
          <a href="/docs/schema" target="_blank">OpenAPI Schema 3.1.1 ↗</a>
          <br />
          <br />
          <a href="/docs/schema?format=postman" target="_blank">Postman Collection 2.1.0 ↗</a>
        </body>
      </html>
    `);
  }
);

app.use((_, res) => {
  return res.status(404).send(HTTP_ERRORS[404]);
});

app.useError((err, _, res, _next) => {
  if (err instanceof HttpError) {
    if (err.statusCode >= 500) {
      console.error(err);
      return res.status(err.statusCode).send(err.errorMessage);
    }
    return res.status(err.statusCode).json({ message: err.message || err.errorMessage });
  }
  console.error(err);
  return res.status(500).send(HTTP_ERRORS[500]);
});

const server = app.listen(3000);
console.log(`Server is running on http://localhost:${(server.address() as AddressInfo).port}`);
