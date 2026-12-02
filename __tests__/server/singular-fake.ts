import assert from 'node:assert'
import { beforeEach, describe, test } from 'vitest'
import request from 'supertest'
import jsonServer from '../../src/server/index.js'
import type { JsonServerApp, JsonServerRouter } from '../../src/server/index.js'

type Db = { user: { name: string; email: string } }

describe('Fake server', () => {
  let server: JsonServerApp
  let router: JsonServerRouter
  let db: Db

  beforeEach(() => {
    db = {
      user: {
        name: 'foo',
        email: 'foo@example.com',
      },
    }

    server = jsonServer.create()
    router = jsonServer.router(db, { _isFake: true })
    server.use(jsonServer.defaults())
    server.use(router)
  })

  describe('POST /:resource', () => {
    test('should not create resource', async () => {
      const user = { name: 'bar' }
      await request(server).post('/user').send(user).expect(201, user)
      assert.notDeepStrictEqual(db.user, user)
    })
  })

  describe('PUT /:resource', () => {
    test('should not update resource', async () => {
      const user = { name: 'bar' }
      await request(server).put('/user').send(user).expect(200, user)
      assert.notDeepStrictEqual(db.user, user)
    })
  })

  describe('PATCH /:resource', () => {
    test('should not update resource', async () => {
      const user = { name: 'bar' }
      await request(server)
        .patch('/user')
        .send(user)
        .expect(200, { name: 'bar', email: 'foo@example.com' })
      assert.notDeepStrictEqual(db.user, user)
    })
  })
})
