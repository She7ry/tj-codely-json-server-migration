import assert from 'node:assert'
import _ from 'lodash'
import { beforeEach, describe, test } from 'vitest'
import request from 'supertest'
import jsonServer from '../../src/server/index.js'
import type { JsonServerApp, JsonServerRouter } from '../../src/server/index.js'

type Post = { id: number; body: string }
// eslint-disable-next-line camelcase -- the data uses a custom foreign key suffix
type Comment = { id: number; post_id: number }

type Db = {
  posts: Post[]
  comments: Comment[]
}

describe('Server with custom foreign key', () => {
  let server: JsonServerApp
  let router: JsonServerRouter
  let db: Db

  beforeEach(() => {
    db = {
      posts: [
        { id: 1, body: 'foo' },
        { id: 2, body: 'bar' },
      ],
      comments: [
        { id: 1, post_id: 1 },
        { id: 2, post_id: 1 },
        { id: 3, post_id: 2 },
      ],
    }

    server = jsonServer.create()
    router = jsonServer.router(db, { foreignKeySuffix: '_id' })
    server.use(jsonServer.defaults())
    server.use(router)
  })

  describe('GET /:parent/:parentId/:resource', () => {
    test('should respond with json and corresponding nested resources', () =>
      request(server)
        .get('/posts/1/comments')
        .expect('Content-Type', /json/)
        .expect(200, [db.comments[0], db.comments[1]]))
  })

  describe('GET /:resource/:id', () => {
    test('should respond with json and corresponding resource', () =>
      request(server)
        .get('/posts/1')
        .expect('Content-Type', /json/)
        .expect(200, db.posts[0]))
  })

  describe('GET /:resource?_embed=', () => {
    test('should respond with corresponding resources and embedded resources', () => {
      const posts: Array<Post & Record<string, unknown>> = _.cloneDeep(db.posts)
      posts[0].comments = [db.comments[0], db.comments[1]]
      posts[1].comments = [db.comments[2]]
      return request(server)
        .get('/posts?_embed=comments')
        .expect('Content-Type', /json/)
        .expect(200, posts)
    })
  })

  describe('GET /:resource/:id?_embed=', () => {
    test('should respond with corresponding resources and embedded resources', () => {
      const post: Post & Record<string, unknown> = _.cloneDeep(db.posts[0])
      post.comments = [db.comments[0], db.comments[1]]
      return request(server)
        .get('/posts/1?_embed=comments')
        .expect('Content-Type', /json/)
        .expect(200, post)
    })
  })

  describe('GET /:resource?_expand=', () => {
    test('should respond with corresponding resource and expanded inner resources', () => {
      const comments: Array<Comment & Record<string, unknown>> = _.cloneDeep(
        db.comments
      )
      comments[0].post = db.posts[0]
      comments[1].post = db.posts[0]
      comments[2].post = db.posts[1]
      return request(server)
        .get('/comments?_expand=post')
        .expect('Content-Type', /json/)
        .expect(200, comments)
    })
  })

  describe('GET /:resource/:id?_expand=', () => {
    test('should respond with corresponding resource and expanded resource', () => {
      const comment: Comment & Record<string, unknown> = _.cloneDeep(
        db.comments[0]
      )
      comment.post = db.posts[0]
      return request(server)
        .get('/comments/1?_expand=post')
        .expect('Content-Type', /json/)
        .expect(200, comment)
    })
  })

  describe('POST /:parent/:parentId/:resource', () => {
    test('should respond with json and set parentId', () =>
      request(server)
        .post('/posts/1/comments')
        .send({ body: 'foo' })
        .expect('Content-Type', /json/)
        .expect(201, { id: 4, post_id: '1', body: 'foo' }))
  })

  describe('DELETE /:resource/:id', () => {
    test('should respond with empty data, destroy resource and dependent resources', async () => {
      await request(server).del('/posts/1').expect({}).expect(200)
      assert.strictEqual(db.posts.length, 1)
      assert.strictEqual(db.comments.length, 1)
    })
  })
})
