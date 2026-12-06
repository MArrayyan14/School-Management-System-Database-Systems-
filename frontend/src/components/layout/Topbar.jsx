import { useEffect, useState } from 'react'
import { LogOut } from 'lucide-react'
import { api } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { BRAND } from '../../config/brand'

export default function Topbar() {
  const { user, logout } = useAuth()
  const [year, setYear] = useState(null)

  useEffect(() => {
    api
      .get('/academic-years')
      .then((res) => setYear(res.data.current))
      .catch(() => setYear(null))
  }, [])

  const isAdmin = user.role === 'Administrator'
  const displayName = isAdmin ? 'Administrator' : user.full_name
  const firstName = isAdmin ? 'Administrator' : user.full_name.split(' ')[0]
  const initials = (isAdmin ? 'AD' : user.full_name)
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-8 backdrop-blur">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
          {BRAND.school} · {BRAND.tagline}
        </p>
        <p className="font-semibold text-slate-800">Welcome back, {firstName}</p>
      </div>

      <div className="flex items-center gap-5">
        {year && (
          <span className="rounded-full bg-blue-50 px-4 py-1.5 text-sm font-medium text-blue-700">
            Academic Year {year}
          </span>
        )}

        <div className="flex items-center gap-3 border-l border-slate-200 pl-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-700 text-sm font-bold text-white">
            {initials}
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-800">{displayName}</p>
            <p className="text-xs text-slate-500">{user.role}</p>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="ml-1 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  )
}
