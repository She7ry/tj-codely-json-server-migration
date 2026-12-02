declare module 'server-ready' {
  interface ServerReady {
    (port: number, cb: (err?: Error) => void): void
    (port: number, host: string, cb: (err?: Error) => void): void
    (port: number, timeout: number, cb: (err?: Error) => void): void
    /** Default timeout (20s) */
    timeout: number
  }

  /** Calls `cb` once a server accepts connections on `port` */
  const serverReady: ServerReady
  export default serverReady
}
