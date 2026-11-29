import { ResponseShape } from './ResponseShape';
import {
  ContextResponseUtil,
  type IOpenAPIResponseContext,
  type OpenAPIResponseObject as ResponseObject,
  type ReferenceObject,
} from '@novice1/api-doc-generator';

export class ContextResponseShape<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  TRes extends ResponseShape<any> = ResponseShape<any>,
> extends ContextResponseUtil {
  constructor(responseShape: TRes) {
    super(responseShape);
  }

  toOpenAPI(): Record<string, ResponseObject | ReferenceObject> {
    const ctxt: IOpenAPIResponseContext = {};
    if (this.code) {
      ctxt.code = this.code;
    }
    if (this.ref) {
      ctxt.ref = this.ref;
    }
    if (this.links) {
      ctxt.links = this.links;
    }
    if (this.default) {
      ctxt.default = this.default;
    }
    if (this.responseUtil instanceof ResponseShape) {
      return this.responseUtil.toOpenAPIRefPreferred(ctxt);
    } else {
      return this.responseUtil.toOpenAPI(ctxt);
    }
  }
}
