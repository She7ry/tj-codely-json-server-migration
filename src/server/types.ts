import type lowdb from 'lowdb'

/**
 * Arbitrary JSON document, its shape is defined by the user's data
 */
export type Document = Record<string, any>

/**
 * Database state: a map of resource names to documents or nested objects
 */
export type Database = Record<string, any>

/**
 * The lowdb (1.0) instance used by JSON Server: a lodash chain wrapper around
 * the database state, augmented by lowdb (`getState`, `setState`, `write`)
 * and by lodash-id (mixed into `_`, see src/types/lodash.d.ts).
 *
 * Collections are dynamic, so `db.get(path)` is cast to `CollectionChain<any>`
 * (or `ObjectChain<any>`) where it's used.
 */
export type LowDb = lowdb.LowdbSync<Database> | lowdb.LowdbAsync<Database>

export interface RouterOptions {
  /** Suffix used to detect foreign keys, e.g. `Id` for `postId` */
  foreignKeySuffix?: string
  /** Internal: serve fake responses without persisting changes */
  _isFake?: boolean
}

export type ResolvedRouterOptions = Required<RouterOptions>

/** Id of a document that references a non-existing parent document */
export interface Removable {
  name: string
  id: unknown
}
