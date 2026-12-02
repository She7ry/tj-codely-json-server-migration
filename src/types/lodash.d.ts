import type { LoDashExplicitWrapper } from 'lodash'
import type {
  Database,
  Document,
  Removable,
  ResolvedRouterOptions,
} from '../server/types.js'

// Methods of lodash-id (see src/types/lodash-id.d.ts), once mixed into lodash
// with `_.mixin(lodashId)`. Called statically, the collection is the first
// argument; called on a chain wrapper, the collection is the wrapped value and
// the result is wrapped too (hence `value()`).
interface LodashIdMethods<T> extends LodashIdMixin<T> {
  /** Document property used as id, 'id' unless overridden */
  id?: string | undefined
}

declare module 'lodash' {
  interface LoDashStatic extends LodashIdMethods<any> {}

  interface LoDashExplicitWrapper<TValue> {
    /** Document property used as id, 'id' unless overridden */
    id?: string | undefined
    __id(): LoDashExplicitWrapper<string>
    getById(id: unknown): LoDashExplicitWrapper<any>
    createId(doc?: unknown): LoDashExplicitWrapper<string | number>
    insert(doc: unknown): LoDashExplicitWrapper<any>
    upsert(doc: unknown): LoDashExplicitWrapper<any>
    updateById(id: unknown, attrs: unknown): LoDashExplicitWrapper<any>
    updateWhere(
      predicate: unknown,
      attrs: unknown
    ): LoDashExplicitWrapper<any[]>
    replaceById(id: unknown, attrs: unknown): LoDashExplicitWrapper<any>
    removeById(id: unknown): LoDashExplicitWrapper<any>
    removeWhere(predicate: unknown): LoDashExplicitWrapper<any[]>
  }
}

// JSON Server's own mixins (src/server/mixins.ts), mixed into lodash with
// `_.mixin(mixins)` the same way
declare module 'lodash' {
  interface LoDashStatic {
    getRemovable(
      db: Database,
      opts: Pick<ResolvedRouterOptions, 'foreignKeySuffix'>
    ): Removable[]
    createId(coll: Document[]): string | number
    deepQuery(value: any, q: string): boolean | undefined
  }

  interface LoDashExplicitWrapper<TValue> {
    getRemovable(
      db: Database,
      opts: Pick<ResolvedRouterOptions, 'foreignKeySuffix'>
    ): LoDashExplicitWrapper<Removable[]>
    createId(coll: Document[]): LoDashExplicitWrapper<string | number>
    deepQuery(value: any, q: string): LoDashExplicitWrapper<boolean | undefined>
  }
}
