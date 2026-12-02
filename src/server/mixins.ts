import { nanoid } from 'nanoid'
import pluralize from 'pluralize'
import type { LoDashStatic } from 'lodash'
import type {
  Database,
  Document,
  Removable,
  ResolvedRouterOptions,
} from './types.js'

// The types these mixins add to lodash are declared in src/types/lodash.d.ts

// Returns document ids that have unsatisfied relations
// Example: a comment that references a post that doesn't exist
export function getRemovable(
  this: LoDashStatic,
  db: Database,
  opts: Pick<ResolvedRouterOptions, 'foreignKeySuffix'>
): Removable[] {
  const _ = this
  const removable: Removable[] = []
  _.each(db, (coll, collName) => {
    _.each(coll, (doc) => {
      _.each(doc, (value, key) => {
        if (new RegExp(`${opts.foreignKeySuffix}$`).test(key)) {
          // Remove foreign key suffix and pluralize it
          // Example postId -> posts
          const refName = pluralize.plural(
            key.replace(new RegExp(`${opts.foreignKeySuffix}$`), '')
          )
          // Test if table exists
          if (db[refName]) {
            // Test if references is defined in table
            const ref = _.getById(db[refName], value)
            if (_.isUndefined(ref)) {
              removable.push({ name: collName, id: doc.id })
            }
          }
        }
      })
    })
  })

  return removable
}

// Return incremented id or uuid
// Used to override lodash-id's createId with utils.createId
export function createId(
  this: LoDashStatic,
  coll: Document[]
): string | number {
  const _ = this
  const idProperty = _.__id()
  if (_.isEmpty(coll)) {
    return 1
  } else {
    // The collection isn't empty, so maxBy() always returns a document
    let id = _(coll).maxBy(idProperty)![idProperty]

    // Increment integer id or generate string id
    return _.isFinite(id) ? ++id : nanoid(7)
  }
}

export function deepQuery(
  this: LoDashStatic,
  value: any,
  q: string
): boolean | undefined {
  const _ = this
  if (value && q) {
    if (_.isArray(value)) {
      for (let i = 0; i < value.length; i++) {
        if (_.deepQuery(value[i], q)) {
          return true
        }
      }
    } else if (_.isObject(value) && !_.isArray(value)) {
      const obj = value as Record<string, unknown>
      for (const k in obj) {
        if (_.deepQuery(obj[k], q)) {
          return true
        }
      }
    } else if (value.toString().toLowerCase().indexOf(q) !== -1) {
      return true
    }
  }
}

const mixins = { getRemovable, createId, deepQuery }

export default mixins
