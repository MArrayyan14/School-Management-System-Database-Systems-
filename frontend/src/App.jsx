import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './brand.css'
import { AuthProvider } from './context/AuthContext'
import { RequireAuth, RequireRole } from './components/common/RouteGuards'
import MainLayout from './components/layout/MainLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import Enrollments from './pages/Enrollments'
import ClassSections from './pages/ClassSections'
import Teachers from './pages/Teachers'
import DepartmentHeads from './pages/DepartmentHeads'
import Subjects from './pages/Subjects'
import Attendance from './pages/Attendance'
import SchoolCalendar from './pages/SchoolCalendar'
import Assessments from './pages/Assessments'
import MarkSheet from './pages/MarkSheet'
import Results from './pages/Results'
import Reports from './pages/Reports'

const ALL = ['Administrator', 'Teacher', 'Department Head']
const ADMIN = ['Administrator']
const MARKERS = ['Administrator', 'Teacher'] // may enter marks

const only = (roles, element) => <RequireRole roles={roles}>{element}</RequireRole>

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            element={
              <RequireAuth>
                <MainLayout />
              </RequireAuth>
            }
          >
            <Route path="/" element={only(ALL, <Dashboard />)} />
            <Route path="/students" element={only(ALL, <Students />)} />
            <Route path="/attendance" element={only(ALL, <Attendance />)} />
            <Route path="/assessments" element={only(ALL, <Assessments />)} />
            <Route path="/assessments/:id/marks" element={only(MARKERS, <MarkSheet />)} />
            <Route path="/results" element={only(ALL, <Results />)} />
            <Route path="/reports" element={only(ALL, <Reports />)} />

            <Route path="/enrollments" element={only(ADMIN, <Enrollments />)} />
            <Route path="/class-sections" element={only(ADMIN, <ClassSections />)} />
            <Route path="/subjects" element={only(ADMIN, <Subjects />)} />
            <Route path="/school-calendar" element={only(ADMIN, <SchoolCalendar />)} />
            <Route path="/teachers" element={only(ADMIN, <Teachers />)} />
            <Route path="/department-heads" element={only(ADMIN, <DepartmentHeads />)} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
