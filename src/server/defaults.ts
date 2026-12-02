import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import logger from 'morgan'
import cors from 'cors'
import compression from 'compression'
import errorhandler from 'errorhandler'
import type {
  ErrorRequestHandler,
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from 'express'
import bodyParser from './body-parser.js'

export interface DefaultsOptions {
  static?: string
  logger?: boolean
  bodyParser?: boolean
  noCors?: boolean
  readOnly?: boolean
  noGzip?: boolean
}

type ResolvedDefaults = DefaultsOptions & {
  logger: boolean
  static: string
}

export default function defaults(
  opts: DefaultsOptions = {}
): Array<RequestHandler | ErrorRequestHandler> {
  const userDir = path.join(process.cwd(), 'public')
  const defaultDir = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../public'
  )
  const staticDir = fs.existsSync(userDir) ? userDir : defaultDir

  const options: ResolvedDefaults = Object.assign(
    { logger: true, static: staticDir },
    opts
  )

  const arr: Array<RequestHandler | ErrorRequestHandler> = []

  // Compress all requests
  if (!options.noGzip) {
    arr.push(compression())
  }

  // Enable CORS for all the requests, including static files
  if (!options.noCors) {
    arr.push(cors({ origin: true, credentials: true }))
  }

  if (process.env.NODE_ENV === 'development') {
    // only use in development
    arr.push(errorhandler())
  }

  // Serve static files
  arr.push(express.static(options.static))

  // Logger
  if (options.logger) {
    const loggerMiddleware = logger('dev', {
      // `path` is added by Express, morgan only knows about `IncomingMessage`
      skip: (req) =>
        process.env.NODE_ENV === 'test' ||
        (req as Request).path === '/favicon.ico',
    })
    arr.push(loggerMiddleware)
  }

  // No cache for IE
  // https://support.microsoft.com/en-us/kb/234067
  arr.push((req: Request, res: Response, next: NextFunction) => {
    res.header('Cache-Control', 'no-cache')
    res.header('Pragma', 'no-cache')
    res.header('Expires', '-1')
    next()
  })

  // Read-only
  if (options.readOnly) {
    arr.push((req: Request, res: Response, next: NextFunction) => {
      if (req.method === 'GET') {
        next() // Continue
      } else {
        res.sendStatus(403) // Forbidden
      }
    })
  }

  // Add middlewares
  if (options.bodyParser) {
    arr.push(...bodyParser)
  }

  return arr
}
