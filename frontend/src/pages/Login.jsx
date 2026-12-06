import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ShieldCheck, ClipboardCheck, BarChart3 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { BRAND } from '../config/brand'

const FEATURES = [
  { icon: ClipboardCheck, text: 'Daily attendance, marked once and never lost' },
  { icon: BarChart3, text: 'Results and reports for every class and year' },
  { icon: ShieldCheck, text: 'Access that matches each staff member’s role' },
]

export default function Login() {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  if (!loading && user) return <Navigate to="/" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(loginId.trim(), password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Could not sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-white">
      {/* Brand panel */}
      <div
        className="relative hidden w-1/2 flex-col justify-between overflow-hidden p-12 text-white lg:flex"
        style={{ background: 'linear-gradient(135deg, #4d0e33 0%, #7b1650 55%, #a82a74 100%)' }}
      >
        <div
          className="absolute -right-24 -top-24 h-80 w-80 rounded-full"
          style={{ background: 'rgba(255,255,255,0.06)' }}
        />
        <div
          className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full"
          style={{ background: 'rgba(255,255,255,0.05)' }}
        />

        <div className="relative">
          <div className="inline-flex rounded-2xl bg-white p-3 shadow-lg">
            <img src={BRAND.logo} alt={BRAND.school} className="h-24 w-24 object-contain" />
          </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight">{BRAND.name}</h1>
          <p className="mt-2 text-lg text-pink-100">{BRAND.tagline}</p>
          <ul className="mt-10 space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-pink-50">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15">
                  <Icon size={18} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm italic text-pink-100">{BRAND.motto}</p>
      </div>

      {/* Sign-in form */}
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <img src={BRAND.logo} alt={BRAND.school} className="h-14 w-14 object-contain" />
            <div>
              <h1 className="text-xl font-bold text-slate-800">{BRAND.name}</h1>
              <p className="text-xs text-slate-500">{BRAND.tagline}</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-slate-800">Sign in</h2>
          <p className="mt-1 text-sm text-slate-500">
            Use the ID and password issued by your school administrator.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="login_id" className="text-sm font-medium text-slate-700">
                ID
              </label>
              <input
                id="login_id"
                autoFocus
                autoComplete="username"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="e.g. TCH003"
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="password" className="text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-3 pr-12 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 mt-0.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !loginId || !password}
              className="w-full rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-slate-400">
            Authorized staff only. Forgot your password? Ask the administrator for a new one.
          </p>
        </div>
      </div>
    </div>
  )
}
