import { AppError } from '../utils/http.js'

// Friendly messages for the constraint names defined in 01_schema.sql
const UNIQUE_MESSAGES = {
  student_registration_no_key: 'A student with this registration number already exists',
  uq_class_section: 'This grade / section already exists for that academic year',
  teacher_email_key: 'A teacher with this email already exists',
  subject_subject_code_key: 'A subject with this code already exists',
  uq_student_section: 'The student is already enrolled in this class section',
  uq_one_active_enrollment: 'The student already has an active enrollment',
  uq_enrollment_assessment: 'A result already exists for this student and assessment',
  uq_school_date: 'This date already exists in the school calendar',
  uq_enrollment_attendance_date: 'Attendance is already recorded for this student on this date',
}

const CHECK_MESSAGES = {
  chk_student_gender: 'gender must be Male, Female or Other',
  chk_section_capacity: 'capacity must be greater than 0',
  chk_attendance_threshold: 'attendance_threshold must be between 0 and 100',
  chk_enrollment_status: 'status must be Active, Completed or Withdrawn',
  chk_parent_contact_status: 'parent_contact_status must be Not Required, Pending or Contacted',
  chk_parent_contact_date: 'parent_contact_date is only allowed when parent_contact_status is Contacted',
  chk_total_marks: 'total_marks must be greater than 0',
  chk_obtained_marks: 'obtained_marks cannot be negative',
  chk_attendance_status: 'status must be Present, Absent or Late',
}
// Shown when a DELETE is blocked by ON DELETE RESTRICT
const FK_DELETE_MESSAGES = {
  fk_enrollment_student:    'This student has enrollments and cannot be deleted. Withdraw the enrollment instead.',
  fk_enrollment_section:    'This class section has enrollments and cannot be deleted.',
  fk_assessment_section:    'This class section has assessments and cannot be deleted.',
  fk_assessment_subject:    'This subject is used by assessments and cannot be deleted.',
  fk_assessment_teacher:    'This teacher has created assessments and cannot be deleted.',
  fk_result_enrollment:     'This enrollment has results and cannot be deleted.',
  fk_result_assessment:     'This assessment already has results and cannot be deleted.',
  fk_attendance_enrollment: 'This enrollment has attendance records and cannot be deleted.',
  fk_attendance_teacher:    'This teacher has marked attendance and cannot be deleted.',
}

// Shown when an INSERT/UPDATE points at a row that doesn't exist
const FK_REFERENCE_MESSAGES = {
  fk_enrollment_student:    'The selected student does not exist.',
  fk_enrollment_section:    'The selected class section does not exist.',
  fk_assessment_section:    'The selected class section does not exist.',
  fk_assessment_subject:    'The selected subject does not exist.',
  fk_assessment_teacher:    'The selected teacher does not exist.',
  fk_result_enrollment:     'The selected enrollment does not exist.',
  fk_result_assessment:     'The selected assessment does not exist.',
  fk_attendance_enrollment: 'The selected enrollment does not exist.',
  fk_attendance_teacher:    'The selected teacher does not exist.',
}
/** Translates a PostgreSQL error into an AppError (or null if unknown). */
function mapPgError(err) {
  const details = { constraint: err.constraint, table: err.table }
  switch (err.code) {
    case '23505': // unique_violation
      return new AppError(409, 'DUPLICATE', UNIQUE_MESSAGES[err.constraint] || 'Duplicate value', details)
      case '23001': // restrict_violation (ON DELETE RESTRICT)
      return new AppError(
        409, 'IN_USE',
        FK_DELETE_MESSAGES[err.constraint] || 'This record is in use by other records and cannot be deleted',
        details
      )
      case '23503': // foreign_key_violation
      if (/is still referenced/i.test(err.detail || '')) {
        return new AppError(
          409, 'IN_USE',
          FK_DELETE_MESSAGES[err.constraint] || 'This record is in use by other records and cannot be deleted',
          details
        )
      }
      return new AppError(
        400, 'INVALID_REFERENCE',
        FK_REFERENCE_MESSAGES[err.constraint] || 'A referenced record does not exist',
        { ...details, detail: err.detail }
      )
    case '23514': // check_violation
      return new AppError(400, 'CHECK_VIOLATION', CHECK_MESSAGES[err.constraint] || 'A value violates a database rule', details)
    case '23502': // not_null_violation
      return new AppError(400, 'VALIDATION_ERROR', `${err.column} is required`, details)
    case 'P0001': // RAISE EXCEPTION from a trigger / stored procedure
      return new AppError(422, 'BUSINESS_RULE_VIOLATION', err.message)
    case '22P02': // invalid_text_representation
    case '22007': // invalid_datetime_format
    case '22008': // datetime_field_overflow
    case '22003': // numeric_value_out_of_range
    case '22001': // string_data_right_truncation
      return new AppError(400, 'VALIDATION_ERROR', 'One of the supplied values has an invalid format or is out of range')
    default:
      if (err.code === 'ECONNREFUSED' || err.code === '57P01' || err.code?.startsWith('08')) {
        return new AppError(503, 'DB_UNAVAILABLE', 'The database is not reachable')
      }
      return null
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: { code: 'ROUTE_NOT_FOUND', message: `Route ${req.method} ${req.originalUrl} does not exist` },
  })
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  let mapped = err instanceof AppError ? err : mapPgError(err)

  if (!mapped && err.type === 'entity.parse.failed') {
    mapped = new AppError(400, 'INVALID_JSON', 'Request body is not valid JSON')
  }

    if (!mapped) {
    console.error('Unhandled error:', err)
    const isDev = process.env.NODE_ENV !== 'production'
    const body = {
      code: 'INTERNAL_ERROR',
      message: isDev
        ? `Server error: ${err.message}${err.code ? ` (code ${err.code})` : ''}`
        : 'Something went wrong on the server',
    }
    return res.status(500).json({ success: false, error: body })
  }

  // `context` lets bulk endpoints say which row failed
  const details = err.context ? { ...(mapped.details || {}), ...err.context } : mapped.details
  res.status(mapped.status).json({
    success: false,
    error: { code: mapped.code, message: mapped.message, ...(details ? { details } : {}) },
  })
}
