declare module 'connect-pause' {
  import type { NextFunction, Request, Response } from 'express'

  interface PauseMiddleware {
    (req: Request, res: Response, next: NextFunction): void
  }

  /** Delays the response by `delay` ms (default 1000) before calling `next` */
  function pause(delay?: number, err?: Error): PauseMiddleware

  export default pause
}
