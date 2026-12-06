import express from 'express'
import authRoutes from './authRoutes.js'
import accountRoutes from './accountRoutes.js'
import { authenticate, authorize } from './middleware.js'

// Call this ONCE in server.js, after express.json()/cors() and BEFORE the
// line that mounts the normal API routes.
function install(app) {
  app.use('/api', express.json())
  app.use('/api/auth', authRoutes)                 // public: login, me
  app.use('/api', authenticate, authorize)         // everything below needs a valid login
  app.use('/api/accounts', accountRoutes)          // administrator: staff accounts
}

export { install }
