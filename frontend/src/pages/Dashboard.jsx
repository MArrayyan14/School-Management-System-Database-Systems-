import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  UserCheck,
  GraduationCap,
  ClipboardList,
  ArrowUpRight,
  AlertTriangle,
} from 'lucide-react'
import { api } from '../api/client'

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setLoading(true)
        setError(null)
        const res = await api.get('/dashboard') // res = { success, data }
        if (!cancelled) setDashboard(res.data)
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load dashboard')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return <p className="text-sm text-slate-500">Loading dashboard...</p>
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <p className="font-medium text-red-700">Could not load the dashboard</p>
        <p className="mt-1 text-sm text-red-600">{error}</p>
        <p className="mt-2 text-xs text-red-500">
          Check that the backend is running on http://localhost:5000.
        </p>
      </div>
    )
  }

  const { stats, low_attendance, missing_attendance, recent_students } = dashboard

  const cards = [
    {
      title: 'Total Students',
      value: stats.total_students,
      subtitle: 'Registered students',
      icon: Users,
      color: 'bg-blue-50 text-blue-700',
    },
    {
      title: 'Attendance Rate',
      value: stats.attendance_rate === null ? '—' : `${stats.attendance_rate}%`,
      subtitle: 'Current attendance',
      icon: UserCheck,
      color: 'bg-green-50 text-green-700',
    },
    {
      title: 'Class Sections',
      value: stats.class_sections,
      subtitle: 'Active sections',
      icon: GraduationCap,
      color: 'bg-purple-50 text-purple-700',
    },
    {
      title: 'Assessments',
      value: stats.assessments,
      subtitle: 'Created this year',
      icon: ClipboardList,
      color: 'bg-orange-50 text-orange-700',
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Welcome back! Here's an overview of your school
          {dashboard.academic_year ? ` (${dashboard.academic_year})` : ''}.
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.title}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">{card.title}</p>
                <div className={`rounded-lg p-3 ${card.color}`}>
                  <Icon size={21} />
                </div>
              </div>
              <h2 className="mt-4 text-3xl font-bold text-slate-800">{card.value}</h2>
              <p className="mt-1 text-xs text-slate-400">{card.subtitle}</p>
            </div>
          )
        })}
      </div>

      {/* Main dashboard content */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-800">Recent Students</h2>
              <p className="mt-1 text-xs text-slate-500">
                Recently registered student records
              </p>
            </div>
            <Link
              to="/students"
              className="flex items-center gap-1 text-sm font-medium text-blue-700"
            >
              View all <ArrowUpRight size={16} />
            </Link>
          </div>

          {recent_students.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No students found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-400">
                    <th className="py-3 font-medium">Registration No.</th>
                    <th className="py-3 font-medium">Student</th>
                    <th className="py-3 font-medium">Class</th>
                    <th className="py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recent_students.map((s) => (
                    <tr
                      key={s.student_id}
                      className="border-b border-slate-50 last:border-0"
                    >
                      <td className="py-4 font-medium text-slate-700">
                        {s.registration_no}
                      </td>
                      <td className="py-4 text-slate-600">
                        {s.first_name} {s.last_name}
                      </td>
                      <td className="py-4 text-slate-600">
                        {s.grade ? `${s.grade}-${s.section_name}` : '—'}
                      </td>
                      <td className="py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            s.enrollment_status === 'Active'
                              ? 'bg-green-50 text-green-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {s.enrollment_status ?? 'Not enrolled'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-orange-50 p-3 text-orange-600">
              <AlertTriangle size={21} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-800">Attendance Alerts</h2>
              <p className="text-xs text-slate-500">Students requiring attention</p>
            </div>
          </div>

          <div className="mt-6 rounded-lg bg-orange-50 p-4">
            <p className="text-2xl font-bold text-orange-700">
              {String(low_attendance.count).padStart(2, '0')}
            </p>
            <p className="mt-1 text-sm font-medium text-orange-800">
              Low attendance students
            </p>
            <p className="mt-2 text-xs text-orange-700">
              Students below their section's attendance threshold.
            </p>
          </div>

          <ul className="mt-4 space-y-2">
            {low_attendance.students.map((s) => (
              <li
                key={s.enrollment_id}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-slate-700">
                  {s.first_name} {s.last_name}
                  <span className="ml-1 text-xs text-slate-400">
                    ({s.grade}-{s.section_name})
                  </span>
                </span>
                <span className="font-medium text-orange-700">
                  {s.attendance_percentage}%
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-5 text-xs text-slate-500">
            Missing attendance entries: {missing_attendance.missing_entries} (
            {missing_attendance.students_affected} student
            {missing_attendance.students_affected === 1 ? '' : 's'})
          </p>
        </div>
      </div>
    </div>
  )
}