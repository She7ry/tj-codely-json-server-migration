import express from 'express'
import _ from 'lodash'
import pluralize from 'pluralize'
import write from './write.js'
import getFullURL from './get-full-url.js'
import * as utils from '../utils.js'
import delay from './delay.js'
import type { CollectionChain } from 'lodash'
import type { NextFunction, Request, Response, Router } from 'express'
import type { ParamsDictionary } from 'express-serve-static-core'
import type { Document, LowDb, ResolvedRouterOptions } from '../types.js'

/**
 * Express parses the query string with `qs`, so a value can be a string, an
 * array of strings or a nested object. Only strings and string arrays are
 * supported here (anything else behaves as in the original implementation),
 * hence this narrower view of `req.query`.
 */
type Query = Record<string, string | string[] | undefined>

type QueryRequest = Request<ParamsDictionary, any, any, Query>

// Same as [].concat(value), which doesn't type-check with a union
function toArray<T>(value: T | T[]): T[] {
  return Array.isArray(value) ? value : [value]
}

export default function plural(
  db: LowDb,
  name: string,
  opts: ResolvedRouterOptions
): Router {
  // Create router
  const router = express.Router()
  router.use(delay)

  // Embed function used in GET /name and GET /name/id
  function embed(resource: Document, e: Query[string]) {
    e &&
      toArray(e).forEach((externalResource) => {
        const collection = db.get(externalResource) as CollectionChain<any>
        if (typeof collection.value === 'function') {
          const query: Document = {}
          const singularResource = pluralize.singular(name)
          query[`${singularResource}${opts.foreignKeySuffix}`] = resource.id
          resource[externalResource] = collection.filter(query).value()
        }
      })
  }

  // Expand function used in GET /name and GET /name/id
  function expand(resource: Document, e: Query[string]) {
    e &&
      toArray(e).forEach((innerResource) => {
        const plural = pluralize.plural(innerResource)
        if (db.get(plural).value()) {
          const prop = `${innerResource}${opts.foreignKeySuffix}`
          resource[innerResource] = db
            .get(plural)
            .getById(resource[prop])
            .value()
        }
      })
  }

  // GET /name
  // GET /name?q=
  // GET /name?attr=&attr=
  // GET /name?_end=&
  // GET /name?_start=&_end=&
  // GET /name?_embed=&_expand=
  function list(req: QueryRequest, res: Response, next: NextFunction) {
    // Resource chain
    let chain = db.get(name) as CollectionChain<any>

    // Remove q, _start, _end, ... from req.query to avoid filtering using those
    // parameters
    let q = req.query.q
    const _start = req.query._start
    const _end = req.query._end
    const _page = req.query._page
    const _sort = req.query._sort
    const _order = req.query._order
    const _limit = req.query._limit
    const _embed = req.query._embed
    const _expand = req.query._expand
    delete req.query.q
    delete req.query._start
    delete req.query._end
    delete req.query._sort
    delete req.query._order
    delete req.query._limit
    delete req.query._embed
    delete req.query._expand

    // Automatically delete query parameters that can't be found
    // in the database
    Object.keys(req.query).forEach((query) => {
      const arr = db.get(name).value()
      for (const i in arr) {
        if (
          _.has(arr[i], query) ||
          query === 'callback' ||
          query === '_' ||
          /_lte$/.test(query) ||
          /_gte$/.test(query) ||
          /_ne$/.test(query) ||
          /_like$/.test(query)
        )
          return
      }
      delete req.query[query]
    })

    if (q) {
      // Full-text search
      if (Array.isArray(q)) {
        q = q[0]
      }

      const search = q.toLowerCase()

      chain = chain.filter((obj) => {
        for (const key in obj) {
          const value = obj[key]
          if (db._.deepQuery(value, search)) {
            return true
          }
        }
        return false
      })
    }

    Object.keys(req.query).forEach((key) => {
      // Don't take into account JSONP query parameters
      // jQuery adds a '_' query parameter too
      if (key !== 'callback' && key !== '_') {
        // Always use an array, in case req.query is an array
        // (keys come from Object.keys, so the value is defined)
        const arr = toArray(req.query[key] as string | string[])

        const isDifferent = /_ne$/.test(key)
        const isRange = /_lte$/.test(key) || /_gte$/.test(key)
        const isLike = /_like$/.test(key)
        const path = key.replace(/(_lte|_gte|_ne|_like)$/, '')

        chain = chain.filter((element) => {
          return arr
            .map(function (value) {
              // get item value based on path
              // i.e post.title -> 'foo'
              const elementValue = _.get(element, path)

              // Prevent toString() failing on undefined or null values
              if (elementValue === undefined || elementValue === null) {
                return undefined
              }

              if (isRange) {
                const isLowerThan = /_gte$/.test(key)

                return isLowerThan
                  ? value <= elementValue
                  : value >= elementValue
              } else if (isDifferent) {
                return value !== elementValue.toString()
              } else if (isLike) {
                return new RegExp(String(value), 'i').test(
                  elementValue.toString()
                )
              } else {
                return value === elementValue.toString()
              }
            })
            .reduce((a, b) => (isDifferent ? a && b : a || b))
        })
      }
    })

    // Sort
    if (_sort) {
      // Repeated parameters yield an array, which isn't supported (as in the
      // original implementation), only a single string is expected here
      const _sortSet = (_sort as string).split(',')
      // lodash accepts "asc"/"desc" (and ignores anything else)
      const _orderSet = ((_order || '') as string)
        .split(',')
        .map((s) => s.toLowerCase()) as Array<'asc' | 'desc'>
      chain = chain.orderBy(_sortSet, _orderSet)
    }

    // Slice result
    if (_end || _limit || _page) {
      // `size()` returns a wrapped number, Node stringifies it for the header
      res.setHeader('X-Total-Count', chain.size() as unknown as number)
      res.setHeader(
        'Access-Control-Expose-Headers',
        `X-Total-Count${_page ? ', Link' : ''}`
      )
    }

    if (_page) {
      let pageNumber = parseInt(String(_page), 10)
      pageNumber = pageNumber >= 1 ? pageNumber : 1
      const limit = parseInt(String(_limit), 10) || 10
      const page = utils.getPage(chain.value(), pageNumber, limit)
      const links: Record<string, string> = {}
      const fullURL = getFullURL(req)

      if (page.first) {
        links.first = fullURL.replace(
          `page=${page.current}`,
          `page=${page.first}`
        )
      }

      if (page.prev) {
        links.prev = fullURL.replace(
          `page=${page.current}`,
          `page=${page.prev}`
        )
      }

      if (page.next) {
        links.next = fullURL.replace(
          `page=${page.current}`,
          `page=${page.next}`
        )
      }

      if (page.last) {
        links.last = fullURL.replace(
          `page=${page.current}`,
          `page=${page.last}`
        )
      }

      res.links(links)
      chain = _.chain(page.items) as CollectionChain<any>
    } else if (_end) {
      const start = parseInt(String(_start), 10) || 0
      const end = parseInt(String(_end), 10)
      chain = chain.slice(start, end)
    } else if (_limit) {
      const start = parseInt(String(_start), 10) || 0
      const limit = parseInt(String(_limit), 10)
      chain = chain.slice(start, start + limit)
    }

    // embed and expand
    chain = chain.cloneDeep().forEach(function (element) {
      embed(element, _embed)
      expand(element, _expand)
    })

    res.locals.data = chain.value()
    next()
  }

  // GET /name/:id
  // GET /name/:id?_embed=&_expand
  function show(req: QueryRequest, res: Response, next: NextFunction) {
    const _embed = req.query._embed
    const _expand = req.query._expand
    const resource = db.get(name).getById(req.params.id).value()

    if (resource) {
      // Clone resource to avoid making changes to the underlying object
      const clone = _.cloneDeep(resource)

      // Embed other resources based on resource id
      // /posts/1?_embed=comments
      embed(clone, _embed)

      // Expand inner resources based on id
      // /posts/1?_expand=user
      expand(clone, _expand)

      res.locals.data = clone
    }

    next()
  }

  // POST /name
  function create(req: QueryRequest, res: Response, next: NextFunction) {
    let resource: Document
    if (opts._isFake) {
      const id = db.get(name).createId().value()
      resource = { ...req.body, id }
    } else {
      resource = db.get(name).insert(req.body).value()
    }

    res.setHeader('Access-Control-Expose-Headers', 'Location')
    res.location(`${getFullURL(req)}/${resource.id}`)

    res.status(201)
    res.locals.data = resource

    next()
  }

  // PUT /name/:id
  // PATCH /name/:id
  function update(req: QueryRequest, res: Response, next: NextFunction) {
    const id = req.params.id
    let resource: Document

    if (opts._isFake) {
      resource = db.get(name).getById(id).value()

      if (req.method === 'PATCH') {
        resource = { ...resource, ...req.body }
      } else {
        resource = { ...req.body, id: resource.id }
      }
    } else {
      // Called on a chain, the collection is the wrapped value
      const chain =
        req.method === 'PATCH'
          ? db.get(name).updateById(id, req.body)
          : db.get(name).replaceById(id, req.body)

      resource = chain.value()
    }

    if (resource) {
      res.locals.data = resource
    }

    next()
  }

  // DELETE /name/:id
  function destroy(req: QueryRequest, res: Response, next: NextFunction) {
    let resource: unknown

    if (opts._isFake) {
      resource = db.get(name).value()
    } else {
      resource = db.get(name).removeById(req.params.id).value()

      // Remove dependents documents
      const removable = db._.getRemovable(db.getState(), opts)
      removable.forEach((item) => {
        db.get(item.name).removeById(item.id).value()
      })
    }

    if (resource) {
      res.locals.data = {}
    }

    next()
  }

  const w = write(db)

  router.route('/').get(list).post(create, w)

  router
    .route('/:id')
    .get(show)
    .put(update, w)
    .patch(update, w)
    .delete(destroy, w)

  return router
}
