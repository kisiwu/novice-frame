import { MediaTypeShape } from './MediaTypeShape';
import {
  type IOpenAPIResponseContext,
  ResponseUtil,
  type OpenAPIResponseObject as ResponseObject,
  type ReferenceObject,
  MediaTypeObject,
  MediaTypeUtil,
} from '@novice1/api-doc-generator';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class ResponseShape<TSchemaMap extends Record<string, any> = object> extends ResponseUtil {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setMediaTypes<TContentType extends string, TMedia extends MediaTypeShape<any>>(
    mediaTypes: Record<TContentType, TMedia>
  ): ResponseShape<
    TSchemaMap & {
      [K in TContentType]: TMedia extends MediaTypeShape<infer S> ? S : unknown;
    }
  >;
  setMediaTypes(mediaTypes: Record<string, MediaTypeObject>): this;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setMediaTypes<TContentType extends string, TMedia extends MediaTypeShape<any>>(
    mediaTypes: Record<TContentType, TMedia>
  ): ResponseShape<
    TSchemaMap & {
      [K in TContentType]: TMedia extends MediaTypeShape<infer S> ? S : unknown;
    }
  > {
    this.content = {};
    for (const key in mediaTypes) {
      super.addMediaType(key, mediaTypes[key]);
    }
    return this;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addMediaType<TContentType extends string, TMedia extends MediaTypeShape<any>>(
    contentType: TContentType,
    mediaType: TMedia
  ): ResponseShape<
    TSchemaMap & {
      [K in TContentType]: TMedia extends MediaTypeShape<infer S> ? S : unknown;
    }
  >;
  addMediaType(contentType: string, mediaType: MediaTypeObject): this;
  addMediaType(contentType: string, mediaType: MediaTypeUtil): this;
  addMediaType(contentType: string): this;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addMediaType<TContentType extends string, TMedia extends MediaTypeShape<any>>(
    contentType: TContentType,
    mediaType: TMedia = {} as TMedia
  ): ResponseShape<
    TSchemaMap & {
      [K in TContentType]: TMedia extends MediaTypeShape<infer S> ? S : unknown;
    }
  > {
    super.addMediaType(contentType, mediaType);
    return this;
  }

  toOpenAPIRefPreferred(): Record<string, ResponseObject | ReferenceObject>;
  toOpenAPIRefPreferred(ctxt: IOpenAPIResponseContext): Record<string, ResponseObject | ReferenceObject>;
  toOpenAPIRefPreferred(ctxt: IOpenAPIResponseContext = {}): Record<string, ResponseObject | ReferenceObject> {
    let name = this.name;
    if (this.code) {
      name = `${this.code}`;
    }
    if (ctxt.code) {
      name = `${ctxt.code}`;
    }
    if (ctxt.default) {
      name = 'default';
    }
    if (this.default) {
      name = 'default';
    }
    if (ctxt.ref) {
      return {
        [name]: {
          $ref: ctxt.ref,
        },
      };
    }
    if (this.ref) {
      return {
        [name]: {
          $ref: this.ref,
        },
      };
    }
    if (this.name) {
      return {
        [name]: {
          $ref: `#/components/responses/${this.name}`,
        },
      };
    }
    return super.toOpenAPI(ctxt);
  }
}
