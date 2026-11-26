export interface SchemaTypeProvider {
  readonly schema: unknown;
  readonly type: unknown;
}

export type ResolveSchema<P extends SchemaTypeProvider, S> = (P & { readonly schema: S })['type'];

export interface DefaultTypeProvider extends SchemaTypeProvider {
  readonly type: unknown;
}
