// lodash-id (https://github.com/typicode/lodash-id) has no types, so its
// module contents are declared here; the methods they add to lodash are
// declared in src/types/lodash.d.ts.
type LodashIdMixin<T> = {
  __id(): string
  getById(
    collection: import('lodash').List<T> | null | undefined,
    id: unknown
  ): T | undefined
  createId(
    collection: import('lodash').List<T> | null | undefined,
    doc?: T
  ): string | number
  insert(collection: import('lodash').List<T>, doc: T): T
  upsert(collection: import('lodash').List<T>, doc: T): T
  updateById(
    collection: import('lodash').List<T>,
    id: unknown,
    attrs: Partial<T>
  ): T | undefined
  updateWhere(
    collection: import('lodash').List<T>,
    predicate: import('lodash').ListIteratee<T>,
    attrs: Partial<T>
  ): T[]
  replaceById(
    collection: import('lodash').List<T>,
    id: unknown,
    attrs: Partial<T>
  ): T | undefined
  removeById(collection: import('lodash').List<T>, id: unknown): T | undefined
  removeWhere(
    collection: import('lodash').List<T>,
    predicate: import('lodash').ListIteratee<T>
  ): T[]
}

declare module 'lodash-id' {
  const lodashId: LodashIdMixin<any>
  export default lodashId
}
