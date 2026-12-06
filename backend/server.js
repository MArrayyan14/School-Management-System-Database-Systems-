import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import pool from './config/db.js'
import apiRoutes from './routes/index.js'
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js'
import { install as installAuth } from './auth/index.js'
dotenv.config()

const app = express()
// Middleware
// CORS_ORIGIN can hold several comma-separated origins, e.g.
// CORS_ORIGIN=http://localhost:5173,http://localhost:4173
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())

app.use(cors({ origin: allowedOrigins }))
app.use(express.json())

// Basic route
app.get('/', (req, res) => {
  res.json({
    message: 'School Management System API is running',
  })
})

// Database connection test
app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        NOW() AS server_time,
        current_database() AS database_name
    `)

    res.status(200).json({
      status: 'success',
      message: 'Backend and PostgreSQL are connected',
      database: result.rows[0].database_name,
      serverTime: result.rows[0].server_time,
    })
  } catch (error) {
    console.error('Database health check failed:', error.message)

    res.status(500).json({
      status: 'error',
      message: 'Database connection failed',
    })
  }
})
installAuth(app)
// Application API (students, attendance, results, reports ...)
app.use('/api', apiRoutes)

// 404 + central error handler (must be last)
app.use(notFoundHandler)
app.use(errorHandler)

// Start server
const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
