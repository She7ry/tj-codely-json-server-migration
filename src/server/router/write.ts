import type { NextFunction, Request, RequestHandler, Response } from 'express'
import type { ParamsDictionary } from 'express-serve-static-core'
import type { LowDb } from '../types.js'

export default function write(
  db: LowDb
): RequestHandler<ParamsDictionary, any, any, any> {
  return (req: Request, res: Response, next: NextFunction) => {
    db.write()
    next()
  }
}
