import { BrowserRouter, Routes, Route } from 'react-router-dom'
import MainLayout from './components/layout/MainLayout'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import Enrollments from './pages/Enrollments'
import Attendance from './pages/Attendance'
import SchoolCalendar from './pages/SchoolCalendar'
import Assessments from './pages/Assessments'
import MarkSheet from './pages/MarkSheet'
import Results from './pages/Results'

function Placeholder({ title }) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">
        This module will be developed next.
      </p>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/enrollments" element={<Enrollments />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/subjects" element={<Placeholder title="Subjects" />} />
          <Route path="/assessments" element={<Assessments />} />
          <Route path="/assessments/:id/marks" element={<MarkSheet />} />
          <Route path="/results" element={<Results />} />
          <Route path="/reports" element={<Placeholder title="Reports" />} />
          <Route path="/settings" element={<SchoolCalendar />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App