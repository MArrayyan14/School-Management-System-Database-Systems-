import pg from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const { Pool, types } = pg

// ---------------------------------------------------------------------------
// Type parsers
// By default node-postgres returns BIGINT and NUMERIC as strings and DATE as a
// JS Date (which shifts by timezone when serialised). The frontend expects:
//   BIGINT  -> number        (ids, counts)
//   NUMERIC -> number        (marks, percentages)
//   DATE    -> 'YYYY-MM-DD' string
// ---------------------------------------------------------------------------
types.setTypeParser(20, (value) => Number(value))     // int8 / BIGINT
types.setTypeParser(1700, (value) => parseFloat(value)) // NUMERIC
types.setTypeParser(1082, (value) => value)           // DATE stays 'YYYY-MM-DD'

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
})

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error)
})

/**
 * Runs `work(client)` inside a single database transaction.
 * COMMIT on success, ROLLBACK (and re-throw) on any error.
 * Used by the bulk attendance / bulk result endpoints so that either every
 * row is saved or none is.
 */
export async function withTransaction(work) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await work(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export default pool