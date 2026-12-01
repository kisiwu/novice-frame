import { isStandardJSONSchemaV1, toJsonSchemaOutput } from '../utils/typed-routing/responses/toJsonSchemaOutput';
import { OpenAPIDelegatingHelper, PostmanDelegatingHelper } from '@novice1/api-doc-delegating-helper';
import { OpenAPIHelperInterface, PostmanHelperInterface } from '@novice1/api-doc-generator';
import { OpenAPIJsonHelper, PostmanJsonHelper } from '@novice1/api-doc-json-helper';

function toJSONSchema(value: unknown) {
  if (isStandardJSONSchemaV1(value)) {
    return toJsonSchemaOutput(value);
  }
  return value;
}

export class OpenAPIStandardSchemaHelper extends OpenAPIJsonHelper {
  constructor(...args: ConstructorParameters<typeof OpenAPIJsonHelper>) {
    args[0].value = toJSONSchema(args[0].value);
    super(...args);
  }
}

export class PostmanStandardSchemaHelper extends PostmanJsonHelper {
  constructor(...args: ConstructorParameters<typeof PostmanJsonHelper>) {
    args[0].value = toJSONSchema(args[0].value);
    super(...args);
  }
}

export class DefaultOpenAPIHelper extends OpenAPIDelegatingHelper {
  static helpers = new Set<new (args: { isRoot?: boolean; value: unknown }) => OpenAPIHelperInterface>();

  override resolveHelpers(): {
    helpers: Set<new (args: { isRoot?: boolean; value: unknown }) => OpenAPIHelperInterface>;
    fallbackHelper: new (args: { isRoot?: boolean; value: unknown }) => OpenAPIHelperInterface;
  } {
    return {
      helpers: DefaultOpenAPIHelper.helpers,
      fallbackHelper: OpenAPIStandardSchemaHelper,
    };
  }
}

export class DefaultPostmanHelper extends PostmanDelegatingHelper {
  static helpers = new Set<new (args: { isRoot?: boolean; value: unknown }) => PostmanHelperInterface>();

  override resolveHelpers(): {
    helpers: Set<new (args: { isRoot?: boolean; value: unknown }) => PostmanHelperInterface>;
    fallbackHelper: new (args: { isRoot?: boolean; value: unknown }) => PostmanHelperInterface;
  } {
    return {
      helpers: DefaultPostmanHelper.helpers,
      fallbackHelper: PostmanStandardSchemaHelper,
    };
  }
}
