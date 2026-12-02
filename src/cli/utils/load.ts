import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import https from 'node:https'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import chalk from 'chalk'
import low from 'lowdb'
import FileAsync from 'lowdb/adapters/FileAsync.js'
import Memory from 'lowdb/adapters/Memory.js'
import * as is from './is.js'
import type { Database, LowDb } from '../../server/types.js'

const require = createRequire(import.meta.url)

const example = {
  posts: [{ id: 1, title: 'json-server', author: 'typicode' }],
  comments: [{ id: 1, body: 'some comment', postId: 1 }],
  profile: { name: 'typicode' },
}

function isErrRequireEsm(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error as NodeJS.ErrnoException).code === 'ERR_REQUIRE_ESM'
  )
}

function isModuleNamespace(value: unknown): value is { default?: unknown } {
  return Object.prototype.toString.call(value) === '[object Module]'
}

/**
 * Loads a JavaScript file, either CommonJS or ES module, and returns what it
 * exports (the default export for ES modules).
 *
 * CommonJS files are loaded with `require()` so the caller can clear
 * `require.cache` to reload them; ES modules are loaded with `import()` as
 * they can't be required by Node < 22.12.
 */
export async function loadModule<T = unknown>(filename: string): Promise<T> {
  let loaded: unknown

  try {
    loaded = require(filename)
  } catch (error) {
    if (isErrRequireEsm(error)) {
      loaded = await import(pathToFileURL(filename).href)
    } else {
      throw error
    }
  }

  if (isModuleNamespace(loaded)) {
    loaded = loaded.default
  }

  return loaded as T
}

export default function load(source: string): Promise<LowDb> {
  if (is.FILE(source)) {
    if (!fs.existsSync(source)) {
      console.log(chalk.yellow(`  Oops, ${source} doesn't seem to exist`))
      console.log(chalk.yellow(`  Creating ${source} with some default data`))
      console.log()
      fs.writeFileSync(source, JSON.stringify(example, null, 2))
    }

    return low(new FileAsync(source))
  } else if (is.URL(source)) {
    // Normalize the source into a URL object.
    const sourceUrl = new URL(source)
    // Pick the client based on the protocol scheme
    const client = sourceUrl.protocol === 'https:' ? https : http

    return new Promise((resolve, reject) => {
      client
        .get(sourceUrl, (res) => {
          let dbData = ''
          res.on('data', (data) => {
            dbData += data
          })

          res.on('end', () => {
            const db: Database = JSON.parse(dbData)
            resolve(low(new Memory()).setState(db))
          })
        })
        .on('error', (error) => {
          return reject(error)
        })
    })
  } else if (is.JS(source)) {
    // Clear cache
    const filename = path.resolve(source)
    delete require.cache[filename]

    return loadModule(filename).then((dataFn) => {
      if (typeof dataFn !== 'function') {
        throw new Error(
          'The database is a JavaScript file but the export is not a function.'
        )
      }

      // Run dataFn to generate data
      const data = dataFn()
      return low(new Memory()).setState(data)
    })
  } else {
    return Promise.reject(new Error(`Unsupported source ${source}`))
  }
}
