
import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import pool from './config/db.js'
import studentRoutes from "./routes/studentRoutes.js";

dotenv.config()

const app = express()

// Middleware
app.use(cors({
  origin: 'http://localhost:5173',
}))

app.use(express.json())

// Basic route
app.get('/', (req, res) => {
  res.json({
    message: 'School Management System API is running',
  })
  app.use("/api/students", studentRoutes);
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

// Start server
const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
