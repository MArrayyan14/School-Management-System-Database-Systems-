
import { Bell, Search } from 'lucide-react'

export default function Topbar() {
  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-8">
      <div>
        <h2 className="text-lg font-semibold text-slate-800">
          Academic Administration
        </h2>
        <p className="text-xs text-slate-500">
          Student Academic Records and Attendance Management
        </p>
      </div>

      <div className="flex items-center gap-5">
        <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 md:flex">
          <Search size={17} className="text-slate-400" />
          <input
            placeholder="Search..."
            className="w-36 text-sm outline-none"
          />
        </div>

        <button className="relative text-slate-500 hover:text-blue-700">
          <Bell size={21} />
        </button>

        <div className="flex items-center gap-3 border-l border-slate-200 pl-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
            A
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-slate-800">
              Administrator
            </p>
            <p className="text-xs text-slate-500">Academic Head</p>
          </div>
        </div>
      </div>
    </header>
  )
}
