import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Layers,
  UserCog,
  CalendarCheck,
  BookOpen,
  ClipboardList,
  ChartColumn,
  FileBarChart,
  Settings,
  School
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Students', path: '/students', icon: Users },
  { name: 'Enrollments', path: '/enrollments', icon: GraduationCap },
  { name: 'Class Sections', path: '/class-sections', icon: Layers },
  { name: 'Teachers', path: '/teachers', icon: UserCog },
  { name: 'Subjects', path: '/subjects', icon: BookOpen },
  { name: 'Attendance', path: '/attendance', icon: CalendarCheck },
  { name: 'Assessments', path: '/assessments', icon: ClipboardList },
  { name: 'Academic Results', path: '/results', icon: ChartColumn },
  { name: 'Reports', path: '/reports', icon: FileBarChart },
]

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
    isActive
      ? 'bg-blue-50 text-blue-700'
      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
  }`

export default function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white">
      
      <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white">
          <School size={23} />
        </div>

        <div>
          <h1 className="font-bold text-slate-800">School ERP</h1>
          <p className="text-xs text-slate-500">Academic Management</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Main Menu
        </p>

        <nav className="space-y-1">
          {navigation.map(({ name, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              className={linkClass}
            >
              <Icon size={19} />
              {name}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-100 p-4">
        <NavLink to="/settings" className={linkClass}>
          <Settings size={19} />
          Settings
        </NavLink>
        <p className="mt-3 px-3 text-xs text-slate-400">
          Academic Year 2026–27
        </p>
      </div>
    </aside>
  )
}