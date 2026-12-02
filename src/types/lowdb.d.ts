// lowdb 1.0 ships without types. @types/lowdb declares its adapters, but
// they aren't reachable through the `lowdb/adapters/*` subpaths with NodeNext
// resolution, so they're declared here (as seen from an ES module).
declare module 'lowdb/adapters/FileAsync.js' {
  import type { AdapterAsync } from 'lowdb'

  const FileAsync: AdapterAsync
  export default FileAsync
}

declare module 'lowdb/adapters/Memory.js' {
  import type { AdapterSync } from 'lowdb'

  interface MemoryAdapter extends AdapterSync {
    // The in-memory adapter takes no source
    new (): AdapterSync
  }

  const Memory: MemoryAdapter
  export default Memory
}

declare module 'lowdb/adapters/FileSync.js' {
  import type { AdapterSync } from 'lowdb'

  const FileSync: AdapterSync
  export default FileSync
}
