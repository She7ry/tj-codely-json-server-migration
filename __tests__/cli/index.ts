import fs from 'node:fs'
import path from 'node:path'
import cp from 'node:child_process'
import assert from 'node:assert'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, test } from 'vitest'
import supertest from 'supertest'
import osTmpdir from 'os-tmpdir'
import tempWrite from 'temp-write'
import mkdirp from 'mkdirp'
import rimraf from 'rimraf'
import serverReady from 'server-ready'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

let PORT = 3100

const middlewareFiles = {
  en: './../../__fixtures__/middlewares/en.js',
  jp: './../../__fixtures__/middlewares/jp.js',
  postbody: './../../__fixtures__/middlewares/postbody.js',
}

const bin = path.join(__dirname, '../../lib/cli/bin.js')

function cli(args: Array<string | number>) {
  return cp.spawn(
    'node',
    ['--', bin, '-p', String(PORT)].concat(args.map(String)),
    {
      cwd: __dirname,
      stdio: ['pipe', process.stdout, process.stderr],
    }
  )
}

// Resolves once the server accepts connections on the port
function waitForServer(port: number): Promise<void> {
  return new Promise((resolve, reject) => {
    serverReady(port, (err) => (err ? reject(err) : resolve()))
  })
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

describe('cli', () => {
  let child: ReturnType<typeof cli>
  let request: ReturnType<typeof supertest>
  let dbFile: string
  let routesFile: string

  beforeEach(() => {
    dbFile = tempWrite.sync(
      JSON.stringify({
        posts: [{ id: 1 }, { _id: 2 }],
        comments: [{ id: 1, post_id: 1 }],
      }),
      'db.json'
    )

    routesFile = tempWrite.sync(
      JSON.stringify({ '/blog/*': '/$1' }),
      'routes.json'
    )

    ++PORT
    request = supertest(`http://localhost:${PORT}`)
  })

  afterEach(() => {
    child.kill('SIGKILL')
  })

  describe('db.json', () => {
    beforeEach(async () => {
      child = cli([dbFile])
      await waitForServer(PORT)
    })

    test('should support JSON file', () => request.get('/posts').expect(200))

    test('should send CORS headers', () => {
      const origin = 'http://example.com'

      return request
        .get('/posts')
        .set('Origin', origin)
        .expect('access-control-allow-origin', origin)
        .expect(200)
    })

    test('should update JSON file', async () => {
      await request.post('/posts').send({ title: 'hello' })
      await delay(1000)
      const str = fs.readFileSync(dbFile, 'utf8')
      assert(str.indexOf('hello') !== -1)
    })
  })

  describe('seed.js', () => {
    beforeEach(async () => {
      child = cli(['../../__fixtures__/seed.js'])
      await waitForServer(PORT)
    })

    test('should support JS file', () => request.get('/posts').expect(200))
  })

  describe('seed.cjs', () => {
    beforeEach(async () => {
      child = cli(['../../__fixtures__/seed.cjs'])
      await waitForServer(PORT)
    })

    test('should support CommonJS file', () =>
      request.get('/posts').expect(200))
  })

  describe('remote db', () => {
    beforeEach(async () => {
      child = cli(['https://jsonplaceholder.typicode.com/db'])
      await waitForServer(PORT)
    })

    test('should support URL file', () => request.get('/posts').expect(200))
  })

  describe('db.json -r routes.json -m middleware.js -i _id --foreignKeySuffix _id --read-only', () => {
    beforeEach(async () => {
      child = cli([
        dbFile,
        '-r',
        routesFile,
        '-m',
        middlewareFiles.en,
        '-i',
        '_id',
        '--read-only',
        '--foreignKeySuffix',
        '_id',
      ])
      await waitForServer(PORT)
    })

    test('should use routes.json and _id as the identifier', () =>
      request.get('/blog/posts/2').expect(200))

    test('should use _id as foreignKeySuffix', async () => {
      const response = await request.get('/posts/1/comments')
      assert.strictEqual(response.body.length, 1)
    })

    test('should apply middlewares', () =>
      request.get('/blog/posts/2').expect('X-Hello', 'World').expect(200))

    test('should allow only GET requests', () =>
      request.post('/blog/posts').expect(403))
  })

  describe('db.json -m first-middleware.js second-middleware.js', () => {
    beforeEach(async () => {
      child = cli([dbFile, '-m', middlewareFiles.en, middlewareFiles.jp])
      await waitForServer(PORT)
    })

    test('should apply all middlewares', () =>
      request
        .get('/posts')
        .expect('X-Hello', 'World')
        .expect('X-Konnichiwa', 'Sekai')
        .expect(200))
  })

  describe('db.json -m postbody-middleware.js', () => {
    beforeEach(async () => {
      child = cli([dbFile, '-m', middlewareFiles.postbody])
      await waitForServer(PORT)
    })

    test('should have post body in middleware', () =>
      request.post('/posts').send({ name: 'test' }).expect('name', 'test'))
  })

  describe('db.json -d 1000', () => {
    beforeEach(async () => {
      child = cli([dbFile, '-d', 1000])
      await waitForServer(PORT)
    })

    test('should delay response', async () => {
      const start = new Date()
      await request.get('/posts').expect(200)
      const end = new Date()
      assert.ok(
        end.getTime() - start.getTime() > 1000,
        "Request wasn't delayed"
      )
    })
  })

  describe('db.json -s ../../__fixtures__/public -S /some/path/snapshots', () => {
    const snapshotsDir = path.join(osTmpdir(), 'snapshots')
    const publicDir = '../../__fixtures__/public'

    beforeEach(async () => {
      rimraf.sync(snapshotsDir)
      mkdirp.sync(snapshotsDir)

      child = cli([dbFile, '-s', publicDir, '-S', snapshotsDir])
      await waitForServer(PORT)
      child.stdin.write('s\n')
      await delay(100)
    })

    test('should serve ../../__fixtures__/public', () =>
      request.get('/').expect(/Hello/).expect(200))

    test('should save a snapshot in snapshots dir', () => {
      assert.strictEqual(fs.readdirSync(snapshotsDir).length, 1)
    })
  })

  describe('../../__fixtures__/seed.json --no-cors=true', () => {
    beforeEach(async () => {
      child = cli(['../../__fixtures__/seed.js', '--no-cors=true'])
      await waitForServer(PORT)
    })

    test('should not send Access-Control-Allow-Origin headers', async () => {
      const origin = 'http://example.com'

      const res = await request.get('/posts').set('Origin', origin).expect(200)
      assert.ok(
        !('access-control-allow-origin' in res.headers),
        'CORS headers were not excluded from response'
      )
    })
  })

  describe('../../__fixtures__/seed.json --no-gzip=true', () => {
    beforeEach(async () => {
      child = cli(['../../__fixtures__/seed.js', '--no-gzip=true'])
      await waitForServer(PORT)
    })

    test('should not set Content-Encoding to gzip', async () => {
      const res = await request.get('/posts').expect(200)
      assert.ok(
        !('content-encoding' in res.headers),
        'Content-Encoding is set to gzip'
      )
    })
  })

  describe('--watch db.json -r routes.json', () => {
    beforeEach(async () => {
      child = cli([dbFile, '-r', routesFile, '--watch'])
      await waitForServer(PORT)
    })

    test('should watch db file', async () => {
      fs.writeFileSync(dbFile, JSON.stringify({ foo: [] }))
      await delay(1000)
      await request.get('/foo').expect(200)
    })

    test('should watch routes file', async () => {
      fs.writeFileSync(routesFile, JSON.stringify({ '/api/*': '/$1' }))
      await delay(1000)
      await request.get('/api/posts').expect(200)
    })
  })

  describe('non existent db.json', () => {
    beforeEach(async () => {
      fs.unlinkSync(dbFile)
      child = cli([dbFile])
      await waitForServer(PORT)
    })

    test("should create JSON file if it doesn't exist", () =>
      request.get('/posts').expect(200))
  })

  describe('db.json with error', () => {
    beforeEach(() => {
      dbFile = tempWrite.sync(JSON.stringify({ 'a/b': [] }), 'db-error.json')
    })

    test('should exit with an error', async () => {
      child = cli([dbFile])
      const code = await new Promise<number | null>((resolve) => {
        child.on('exit', resolve)
      })
      assert.strictEqual(code, 1, 'should exit with error code')
    })
  })
})
