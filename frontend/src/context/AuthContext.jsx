import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, TOKEN_KEY } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore the session after a page refresh
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) {
      setLoading(false)
      return
    }
    api
      .get('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false))
  }, [])

  // The API client fires this when the server says the session is over
  useEffect(() => {
    const onExpired = () => setUser(null)
    window.addEventListener('auth:expired', onExpired)
    return () => window.removeEventListener('auth:expired', onExpired)
  }, [])

  const login = useCallback(async (loginId, password) => {
    const res = await api.post('/auth/login', { login_id: loginId, password })
    localStorage.setItem(TOKEN_KEY, res.data.token)
    setUser(res.data.user)
    return res.data.user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }, [])

  const value = useMemo(() => {
    const role = user?.role
    const isAdmin = role === 'Administrator'
    const isTeacher = role === 'Teacher'
    const isDeptHead = role === 'Department Head'
    const hide = { display: 'none' }
    return {
      user,
      loading,
      login,
      logout,
      isAdmin,
      isTeacher,
      isDeptHead,
      // Spread these onto a button: style={adminOnly}
      adminOnly: isAdmin ? undefined : hide, // hidden unless Administrator
      writerOnly: isAdmin || isTeacher ? undefined : hide, // hidden for Department Head
    }
  }, [user, loading, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
