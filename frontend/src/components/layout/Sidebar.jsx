import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Layers,
  UserCog,
  UserRoundCheck,
  CalendarCheck,
  CalendarDays,
  BookOpen,
  ClipboardList,
  ChartColumn,
  FileBarChart,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { BRAND } from '../../config/brand'

const ALL = ['Administrator', 'Teacher', 'Department Head']
const ADMIN = ['Administrator']

const SECTIONS = [
  {
    title: 'Main Menu',
    items: [
      { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ALL },
      { name: 'Students', path: '/students', icon: Users, roles: ALL },
      { name: 'Attendance', path: '/attendance', icon: CalendarCheck, roles: ALL },
      { name: 'Assessments', path: '/assessments', icon: ClipboardList, roles: ALL },
      { name: 'Academic Results', path: '/results', icon: ChartColumn, roles: ALL },
      { name: 'Reports', path: '/reports', icon: FileBarChart, roles: ALL },
    ],
  },
  {
    title: 'Administration',
    items: [
      { name: 'Enrollments', path: '/enrollments', icon: GraduationCap, roles: ADMIN },
      { name: 'Class Sections', path: '/class-sections', icon: Layers, roles: ADMIN },
      { name: 'Subjects', path: '/subjects', icon: BookOpen, roles: ADMIN },
      { name: 'School Calendar', path: '/school-calendar', icon: CalendarDays, roles: ADMIN },
      { name: 'Teachers', path: '/teachers', icon: UserCog, roles: ADMIN },
      { name: 'Department Heads', path: '/department-heads', icon: UserRoundCheck, roles: ADMIN },
    ],
  },
]

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
    isActive
      ? 'bg-blue-50 text-blue-700'
      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
  }`

export default function Sidebar() {
  const { user } = useAuth()

  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white">
      <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-5">
        <img src={BRAND.logo} alt={BRAND.school} className="h-12 w-12 object-contain" />
        <div className="leading-tight">
          <h1 className="text-lg font-extrabold text-blue-700">{BRAND.name}</h1>
          <p className="text-[11px] text-slate-500">{BRAND.school}</p>
        </div>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-4 py-6">
        {SECTIONS.map((section) => {
          const items = section.items.filter((item) => item.roles.includes(user.role))
          if (items.length === 0) return null
          return (
            <div key={section.title}>
              <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                {section.title}
              </p>
              <nav className="space-y-1">
                {items.map(({ name, path, icon: Icon }) => (
                  <NavLink key={path} to={path} end={path === '/'} className={linkClass}>
                    <Icon size={19} />
                    {name}
                  </NavLink>
                ))}
              </nav>
            </div>
          )
        })}
      </div>

      <div className="border-t border-slate-100 px-6 py-4">
        <p className="text-xs italic text-blue-700">{BRAND.motto}</p>
      </div>
    </aside>
  )
}
