import express from 'express'
import methodOverride from 'method-override'
import _ from 'lodash'
import lodashId from 'lodash-id'
import low from 'lowdb'
import Memory from 'lowdb/adapters/Memory.js'
import FileSync from 'lowdb/adapters/FileSync.js'
import bodyParser from '../body-parser.js'
import validateData from './validate-data.js'
import plural from './plural.js'
import nested from './nested.js'
import singular from './singular.js'
import mixins from '../mixins.js'
import type { NextFunction, Request, Response } from 'express'
import type {
  Database,
  LowDb,
  ResolvedRouterOptions,
  RouterOptions,
} from '../types.js'

export type { RouterOptions } from '../types.js'

/** Express router, with the lowdb instance and the render function exposed */
export interface JsonServerRouter extends express.Router {
  db: LowDb
  render(req: Request, res: Response): void
}

export default function router(
  db: string | Database | LowDb,
  opts: RouterOptions = {}
): JsonServerRouter {
  const options: ResolvedRouterOptions = Object.assign(
    { foreignKeySuffix: 'Id', _isFake: false },
    opts
  )

  let database: LowDb

  if (typeof db === 'string') {
    database = low(new FileSync(db))
  } else if (!_.has(db, '__chain__') || !_.has(db, '__wrapped__')) {
    database = low(new Memory()).setState(db)
  } else {
    database = db as LowDb
  }

  // Create router
  const router = express.Router() as JsonServerRouter

  // Add middlewares
  router.use(methodOverride())
  router.use(bodyParser)

  validateData(database.getState())

  // Add lodash-id methods to db
  database._.mixin(lodashId)

  // Add specific mixins
  database._.mixin(mixins)

  // Expose database
  router.db = database

  // Expose render
  router.render = (req, res) => {
    res.jsonp(res.locals.data)
  }

  // GET /db
  router.get('/db', (req, res) => {
    res.jsonp(database.getState())
  })

  // Handle /:parent/:parentId/:resource
  router.use(nested(options))

  // Create routes
  database
    .forEach((value, key) => {
      if (key === '$schema') {
        // ignore $schema
        return
      }

      if (_.isPlainObject(value)) {
        router.use(`/${key}`, singular(database, key, options))
        return
      }

      if (_.isArray(value)) {
        router.use(`/${key}`, plural(database, key, options))
        return
      }

      const sourceMessage = ''
      // if (!_.isObject(source)) {
      //   sourceMessage = `in ${source}`
      // }

      const msg =
        `Type of "${key}" (${typeof value}) ${sourceMessage} is not supported. ` +
        `Use objects or arrays of objects.`

      throw new Error(msg)
    })
    .value()

  router.use((req, res) => {
    if (!res.locals.data) {
      res.status(404)
      res.locals.data = {}
    }

    router.render(req, res)
  })

  router.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error(err.stack)
    res.status(500).send(err.stack)
  })

  return router
}
