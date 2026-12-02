import express from 'express'
import defaults from './defaults.js'
import router from './router/index.js'
import rewriter from './rewriter.js'
import bodyParser from './body-parser.js'
import type { LowDb } from './types.js'

/** Express application, with the lowdb instance exposed by the CLI */
export interface JsonServerApp extends express.Express {
  db?: LowDb | undefined
}

export function create(): JsonServerApp {
  return express().set('json spaces', 2)
}

export { defaults, router, rewriter, bodyParser }

export type { DefaultsOptions } from './defaults.js'
export type { JsonServerRouter } from './router/index.js'
export type { Routes } from './rewriter.js'
export type {
  Database,
  Document,
  LowDb,
  Removable,
  RouterOptions,
} from './types.js'

const jsonServer = { create, defaults, router, rewriter, bodyParser }

export default jsonServer
