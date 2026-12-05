import { BrowserRouter, Routes, Route } from 'react-router-dom'
import MainLayout from './components/layout/MainLayout'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import Enrollments from './pages/Enrollments'
import ClassSections from './pages/ClassSections'
import Teachers from './pages/Teachers'
import Subjects from './pages/Subjects'
import Attendance from './pages/Attendance'
import SchoolCalendar from './pages/SchoolCalendar'
import Assessments from './pages/Assessments'
import MarkSheet from './pages/MarkSheet'
import Results from './pages/Results'
import Reports from './pages/Reports'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/enrollments" element={<Enrollments />} />
          <Route path="/class-sections" element={<ClassSections />} />
          <Route path="/teachers" element={<Teachers />} />
          <Route path="/subjects" element={<Subjects />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/assessments" element={<Assessments />} />
          <Route path="/assessments/:id/marks" element={<MarkSheet />} />
          <Route path="/results" element={<Results />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<SchoolCalendar />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App