import express from 'express'
import write from './write.js'
import getFullURL from './get-full-url.js'
import delay from './delay.js'
import type { NextFunction, Request, Response, Router } from 'express'
import type { ObjectChain } from 'lodash'
import type { LowDb, ResolvedRouterOptions } from '../types.js'

export default function singular(
  db: LowDb,
  name: string,
  opts: ResolvedRouterOptions
): Router {
  const router = express.Router()
  router.use(delay)

  function show(req: Request, res: Response, next: NextFunction) {
    res.locals.data = db.get(name).value()
    next()
  }

  function create(req: Request, res: Response, next: NextFunction) {
    if (opts._isFake) {
      res.locals.data = req.body
    } else {
      db.set(name, req.body).value()
      res.locals.data = db.get(name).value()
    }

    res.setHeader('Access-Control-Expose-Headers', 'Location')
    res.location(`${getFullURL(req)}`)

    res.status(201)
    next()
  }

  function update(req: Request, res: Response, next: NextFunction) {
    if (opts._isFake) {
      if (req.method === 'PUT') {
        res.locals.data = req.body
      } else {
        const resource = db.get(name).value()
        res.locals.data = { ...resource, ...req.body }
      }
    } else {
      if (req.method === 'PUT') {
        db.set(name, req.body).value()
      } else {
        ;(db.get(name) as ObjectChain<any>).assign(req.body).value()
      }

      res.locals.data = db.get(name).value()
    }

    next()
  }

  const w = write(db)

  router.route('/').get(show).post(create, w).put(update, w).patch(update, w)

  return router
}
