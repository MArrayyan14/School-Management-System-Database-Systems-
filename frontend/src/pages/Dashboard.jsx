
import {
  Users,
  UserCheck,
  GraduationCap,
  ClipboardList,
  ArrowUpRight,
  AlertTriangle
} from 'lucide-react'

const stats = [
  {
    title: 'Total Students',
    value: '1,248',
    subtitle: 'Registered students',
    icon: Users,
    color: 'bg-blue-50 text-blue-700',
  },
  {
    title: 'Attendance Rate',
    value: '94.2%',
    subtitle: 'Current attendance',
    icon: UserCheck,
    color: 'bg-green-50 text-green-700',
  },
  {
    title: 'Class Sections',
    value: '24',
    subtitle: 'Active sections',
    icon: GraduationCap,
    color: 'bg-purple-50 text-purple-700',
  },
  {
    title: 'Assessments',
    value: '18',
    subtitle: 'Created this year',
    icon: ClipboardList,
    color: 'bg-orange-50 text-orange-700',
  },
]

const recentStudents = [
  { id: 'STU-1001', name: 'Ali Khan', grade: '9-A', status: 'Active' },
  { id: 'STU-1002', name: 'Sara Ahmed', grade: '9-A', status: 'Active' },
  { id: 'STU-1003', name: 'Hamza Malik', grade: '9-A', status: 'Active' },
  { id: 'STU-1004', name: 'Ayesha Sheikh', grade: '9-A', status: 'Active' },
]

export default function Dashboard() {
  return (
    <div className="space-y-8">

      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Welcome back! Here's an overview of your school.
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div
              key={stat.title}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {stat.title}
                </p>

                <div className={`rounded-lg p-3 ${stat.color}`}>
                  <Icon size={21} />
                </div>
              </div>

              <h2 className="mt-4 text-3xl font-bold text-slate-800">
                {stat.value}
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                {stat.subtitle}
              </p>
            </div>
          )
        })}
      </div>

      {/* Main dashboard content */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-800">
                Recent Students
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Recently registered student records
              </p>
            </div>

            <button className="flex items-center gap-1 text-sm font-medium text-blue-700">
              View all <ArrowUpRight size={16} />
            </button>
          </div>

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
                {recentStudents.map((student) => (
                  <tr
                    key={student.id}
                    className="border-b border-slate-50 last:border-0"
                  >
                    <td className="py-4 font-medium text-slate-700">
                      {student.id}
                    </td>
                    <td className="py-4 text-slate-600">
                      {student.name}
                    </td>
                    <td className="py-4 text-slate-600">
                      {student.grade}
                    </td>
                    <td className="py-4">
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                        {student.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-orange-50 p-3 text-orange-600">
              <AlertTriangle size={21} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-800">
                Attendance Alerts
              </h2>
              <p className="text-xs text-slate-500">
                Students requiring attention
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-lg bg-orange-50 p-4">
            <p className="text-2xl font-bold text-orange-700">03</p>
            <p className="mt-1 text-sm font-medium text-orange-800">
              Low attendance students
            </p>
            <p className="mt-2 text-xs text-orange-700">
              Students below their section's attendance threshold.
            </p>
          </div>

          <p className="mt-5 text-xs leading-5 text-slate-400">
            Attendance alerts will be populated using the database reports.
          </p>
        </div>

      </div>
    </div>
  )
}
