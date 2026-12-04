import { type DocsConfig, type DocsOptions, type IDocsShape } from './docs';
import { DefaultOpenAPIHelper, DefaultPostmanHelper } from './docs/helpers';
import { createDocsRouter } from './routers/docs';
import type { ISecurityShape } from './security';
import { OAuth2Util, OpenAPI, Postman } from '@novice1/api-doc-generator';
import { FrameworkApp, type FrameworkOptions as BaseFrameworkOptions, type Options } from '@novice1/app';
import routing from '@novice1/routing';
import type * as bodyParser from 'body-parser';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import type http from 'node:http';

export * from '@novice1/app';

/**
 * Framework options interface
 */
export interface FrameworkOptions extends BaseFrameworkOptions {
  bodyParser?: {
    json?: bodyParser.OptionsJson;
    urlencoded?: bodyParser.OptionsUrlencoded;
  };
  cookieParser?: {
    secret?: string | string[];
    options?: cookieParser.CookieParseOptions;
  };
  cors?: cors.CorsOptions | cors.CorsOptionsDelegate<cors.CorsRequest> | boolean;
}

/**
 * Frame options interface
 */
export interface FrameOptions extends Options {
  docs?: DocsConfig | IDocsShape;
  framework?: FrameworkOptions;
  security?: ISecurityShape;
}

/**
 * Main Frame class
 */
export class Frame extends FrameworkApp {
  #docsDisabled: boolean = false;

  #docsPath: string = '/docs';

  #docsOptions: DocsOptions = {};

  /**
   * Documentation instances
   */
  protected docs: { openapi: OpenAPI; postman: Postman };

  /**
   * Get the OpenAPI documentation instance
   */
  get openapi() {
    return this.docs.openapi;
  }

  /**
   * Get the Postman documentation instance
   */
  get postman() {
    return this.docs.postman;
  }

  constructor(config?: FrameOptions) {
    // make sure there is a config
    config = { ...config };

    // make sure there is a framework config
    config.framework = config.framework || {};

    // add default middlewares
    config.framework.middlewares = config.framework.middlewares || [];
    if (config.framework.cors) {
      config.framework.middlewares.unshift(
        typeof config.framework.cors == 'boolean' ? cors() : cors(config.framework.cors)
      );
    }
    config.framework.middlewares.unshift(
      cookieParser(config.framework.cookieParser?.secret, config.framework.cookieParser?.options),
      express.json(config.framework.bodyParser?.json),
      express.urlencoded(config.framework.bodyParser?.urlencoded || { extended: true })
    );

    // add default auth
    config.framework.auth = config.framework.auth || [];
    if (config.security) {
      const authHandlers = config.security.authHandlers();
      config.framework.auth.push(...authHandlers);
    }

    // add default validator if none was specified
    if (!config.framework.validators?.length) {
      config.framework.validators = config.framework.validators || [];
      // No more default validators, avoiding extra dependencies
    }

    // add default routers
    config.routers = config.routers || [];
    if (config.framework.cors) {
      config.routers.unshift(
        routing().options(
          {
            path: '*splat',
            parameters: {
              undoc: true,
            },
          },
          typeof config.framework.cors == 'boolean' ? cors() : cors(config.framework.cors)
        )
      );
    }
    if (config.security?.router) {
      const securityRouter = config.security.router();
      if (securityRouter) {
        config.routers.push(securityRouter);
      }
    }

    super(config);

    let docsConfig: DocsConfig | undefined;
    if (config?.docs) {
      if ('docs' in config.docs) {
        docsConfig = config.docs.docs();
      } else {
        docsConfig = config?.docs;
      }
    }

    // register helper classes from the docs config
    if (docsConfig?.openAPIOptions?.helperClasses) {
      for (const helperClass of docsConfig.openAPIOptions.helperClasses) {
        DefaultOpenAPIHelper.helpers.add(helperClass);
      }
    }
    if (docsConfig?.postmanOptions?.helperClasses) {
      for (const helperClass of docsConfig.postmanOptions.helperClasses) {
        DefaultPostmanHelper.helpers.add(helperClass);
      }
    }

    this.docs = {
      openapi: new OpenAPI({
        helperClass: DefaultOpenAPIHelper,
        helperSchemaProperty: 'schema',
        version: '3.1.1',
        ...(docsConfig?.openAPIOptions || {}),
      }),
      postman: new Postman({
        helperClass: DefaultPostmanHelper,
        helperSchemaProperty: 'schema',
        ...(docsConfig?.postmanOptions || {}),
      }),
    };

    if (docsConfig?.disabled) {
      this.#docsDisabled = !!docsConfig.disabled;
    }

    if (docsConfig?.path) {
      this.#docsPath = docsConfig.path;
    }

    if (docsConfig?.title) {
      this.docs.openapi.setTitle(docsConfig?.title);
      this.docs.postman.setName(docsConfig?.title);
    } else {
      this.docs.openapi.setTitle('API documentation');
      this.docs.postman.setName('API documentation');
    }

    if (docsConfig?.consumes) {
      this.docs.openapi.setConsumes(docsConfig?.consumes);
      this.docs.postman.setConsumes(docsConfig?.consumes);
    } else {
      this.docs.openapi.setConsumes(['application/json']);
      this.docs.postman.setConsumes(['application/json']);
    }

    if (docsConfig?.license) {
      if (typeof docsConfig?.license === 'string') this.docs.openapi.setLicense(docsConfig?.license);
      else this.docs.openapi.setLicense(docsConfig?.license);
    }

    if (docsConfig?.version) {
      this.docs.openapi.setVersion(docsConfig.version);
      this.docs.postman.setVersion(docsConfig.version);
    }

    if (docsConfig?.host?.url) {
      const hostUrl = docsConfig.host.url;
      const regex = /(?<=(?<!\{)\{)[^{}]*(?=\}(?!\}))/g;
      const variables = docsConfig.host.variables;

      this.docs.openapi.setServers(docsConfig.host);

      this.docs.postman.setHost(
        hostUrl.replace(regex, (match) => {
          return `{${match}}`;
        })
      );

      if (variables && Object.keys(variables).length) {
        Object.keys(variables).forEach((varName) => {
          this.docs.postman.addVariable({
            description: variables[varName].description,
            key: varName,
            name: varName,
            value: variables[varName].default,
          });
        });
      }
    }

    if (docsConfig?.security) {
      this.docs.openapi.addSecurityScheme(docsConfig?.security).setDefaultSecurity(docsConfig?.security);
      this.docs.postman.setDefaultSecurity(docsConfig?.security);
    } else if (config.security) {
      const securityScheme = config.security.scheme();
      this.docs.openapi.addSecurityScheme(securityScheme).setDefaultSecurity(securityScheme);
      if (securityScheme instanceof OAuth2Util && !securityScheme.getHost() && this.docs.postman.getHost().length) {
        securityScheme.setHost(this.docs.postman.getHost()[0]);
      }
      this.docs.postman.setDefaultSecurity(securityScheme);
    }

    if (docsConfig?.examples) {
      this.docs.openapi.setExamples(docsConfig.examples);
    }

    if (docsConfig?.schemas) {
      this.docs.openapi.setSchemas(docsConfig.schemas);
    }

    if (docsConfig?.responses) {
      this.docs.openapi.setResponses(docsConfig?.responses);
    }

    if (docsConfig?.tags) {
      for (const tag of docsConfig.tags) {
        this.docs.openapi.addTag({
          name: tag.name,
          description: tag.description,
          externalDocs: tag.externalDocs,
        });
        this.docs.postman.addFolder({
          item: [],
          auth: tag.auth,
          description: tag.description,
          event: tag.event,
          name: tag.name,
          protocolProfileBehavior: tag.protocolProfileBehavior,
          variable: tag.variable,
        });
      }
    }

    if (docsConfig?.options) {
      this.#docsOptions = docsConfig.options;
    }

    this._addDocsRoute();
  }

  private _addDocsRoute() {
    if (!this.#docsDisabled) {
      this.addRouters(createDocsRouter(this.#docsPath, this.docs, this.#docsOptions));
    }
  }

  /**
   * Remove all routes related to docs and re-add them
   */
  refreshDocs() {
    if (!this.#docsDisabled) {
      this.docs.openapi.removeAll();
      this.docs.postman.removeAll();
      this.docs.openapi.add(this.meta);
      this.docs.postman.add(this.meta);
    }
  }

  /**
   * Build the HTTP server and refresh the docs before returning it
   */
  build<T extends http.ServerOptions = http.ServerOptions>(
    options?: T | null,
    mod?: {
      createServer(requestListener?: http.RequestListener): http.Server;
      createServer(options: T, requestListener?: http.RequestListener | undefined): http.Server;
    }
  ): http.Server {
    const result = super.build(options, mod);
    if (!this.#docsDisabled) {
      this.refreshDocs();
    }
    return result;
  }
}
