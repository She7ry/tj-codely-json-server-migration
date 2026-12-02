import url from 'node:url'
import type { Request } from 'express'

export default function getFullURL(req: Request): string {
  const root = url.format({
    protocol: req.protocol,
    host: req.get('host'),
  })

  return `${root}${req.originalUrl}`
}
