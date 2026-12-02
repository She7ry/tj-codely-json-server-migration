import { describe, test, beforeEach } from 'vitest'
import request from 'supertest'
import jsonServer from '../../src/server/index.js'
import type { JsonServerApp, JsonServerRouter } from '../../src/server/index.js'

type Db = {
  $schema: string
  user: { name: string; email: string }
}

describe('$schema-ignore', () => {
  let server: JsonServerApp
  let router: JsonServerRouter
  let db: Db

  beforeEach(() => {
    db = {
      $schema: 'http://some.schema.somewhere/',
      user: {
        name: 'foo',
        email: 'foo@example.com',
      },
    }

    server = jsonServer.create()
    router = jsonServer.router(db)
    server.use(jsonServer.defaults())
    server.use(router)
  })

  test('doesnt error with $schema node', () => {
    return request(server).get('/user').expect(200, db.user)
  })
})
