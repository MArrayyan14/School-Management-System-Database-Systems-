// Works with whatever ../config/db.js exports: the pool as the default export,
// a named "pool", a getPool() function, or a named query() function.
import * as dbModule from '../config/db.js'

function target() {
  if (typeof dbModule.getPool === 'function') return dbModule.getPool()
  const d = dbModule.default
  return dbModule.pool ?? d?.pool ?? (d && typeof d.query === 'function' ? d : null) ?? dbModule
}

export default {
  query: (text, params) => target().query(text, params),
}
