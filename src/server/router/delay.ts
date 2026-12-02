import pause from 'connect-pause'
import type { NextFunction, Request, Response } from 'express'

export default function delay(req: Request, res: Response, next: NextFunction) {
  // NOTE: for some reason unknown to me, if the default is 0, the tests seems to add 2 seconds
  // NOTE: each test, a default value of 1 does not seem to be effected by that issue
  // parseFloat() coerces its argument to a string, so String() preserves the original behaviour
  const _delay = !isNaN(parseFloat(String(req.query._delay)))
    ? parseFloat(String(req.query._delay))
    : 1
  delete req.query._delay
  pause(_delay)(req, res, next)
}
