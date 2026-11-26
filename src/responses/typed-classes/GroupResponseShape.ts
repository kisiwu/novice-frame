import { ResponseShape } from './ResponseShape';
import {
  type BaseResponseUtil,
  GroupResponseUtil,
  type OpenAPIResponseObject as ResponseObject,
  type ReferenceObject,
} from '@novice1/api-doc-generator';
import extend from 'extend';

export class GroupResponseShape<
  const TContexts extends BaseResponseUtil[] = BaseResponseUtil[],
> extends GroupResponseUtil {
  constructor(responseUtils: TContexts) {
    super(responseUtils);
    this.responseUtils = responseUtils;
  }
  toOpenAPIRefPreferred(): Record<string, ResponseObject | ReferenceObject> {
    let r: Record<string, ResponseObject | ReferenceObject> = {};
    this.responseUtils.forEach((builder) => {
      if (builder instanceof ResponseShape) {
        r = extend(r, builder.toOpenAPIRefPreferred());
      } else {
        r = extend(r, builder.toOpenAPI());
      }
    });
    return r;
  }
}
