import { beforeEach, describe, test } from 'vitest'
import request from 'supertest'
import jsonServer from '../../src/server/index.js'
import type { JsonServerApp, JsonServerRouter } from '../../src/server/index.js'

type Db = { user: { name: string; email: string } }

describe('Server', () => {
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
    router = jsonServer.router(db)
    server.use(jsonServer.defaults())
    server.use(router)
  })

  describe('GET /:resource', () => {
    test('should respond with corresponding resource', () =>
      request(server).get('/user').expect(200, db.user))
  })

  describe('POST /:resource', () => {
    test('should create resource', () => {
      const user = { name: 'bar' }
      return request(server).post('/user').send(user).expect(201, user)
    })
  })

  describe('PUT /:resource', () => {
    test('should update resource', () => {
      const user = { name: 'bar' }
      return request(server).put('/user').send(user).expect(200, user)
    })
  })

  describe('PATCH /:resource', () => {
    test('should update resource', () =>
      request(server)
        .patch('/user')
        .send({ name: 'bar' })
        .expect(200, { name: 'bar', email: 'foo@example.com' }))
  })
})
