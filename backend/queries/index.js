import { studentQueries } from './studentQueries.js'
import { sectionQueries } from './sectionQueries.js'
import { teacherQueries, subjectQueries } from './teacherSubjectQueries.js'
import { enrollmentQueries } from './enrollmentQueries.js'
import { assessmentQueries, resultQueries } from './assessmentQueries.js'
import { attendanceQueries } from './attendanceQueries.js'
import { schoolDayQueries } from './schoolDayQueries.js'
import { dashboardQueries, reportQueries } from './dashboardReportQueries.js'

export {
  studentQueries, sectionQueries, teacherQueries, subjectQueries,
  enrollmentQueries, assessmentQueries, resultQueries,
  attendanceQueries, schoolDayQueries, dashboardQueries, reportQueries,
}

/** Flat list of every query (used by scripts/generate-sql-catalog.js). */
export const allQueries = [
  studentQueries, dashboardQueries, enrollmentQueries, attendanceQueries,
  subjectQueries, assessmentQueries, resultQueries, reportQueries,
  sectionQueries, teacherQueries, schoolDayQueries,
].flatMap((group) => Object.values(group))
