import express from 'express'
import rewrite from 'express-urlrewrite'
import type { Router } from 'express'

// Custom routes: "/blog/:resource/:id/show": "/:resource/:id"
export type Routes = Record<string, string>

export default function rewriter(routes: Routes): Router {
  const router = express.Router()

  router.get('/__rules', (req, res) => {
    res.json(routes)
  })

  Object.keys(routes).forEach((key) => {
    router.use(rewrite(key, routes[key]))
  })

  return router
}
