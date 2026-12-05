import CrudPage from '../components/common/CrudPage'
import { sectionApi } from '../services/masterDataService'

export default function ClassSections() {
  return (
    <CrudPage
      title="Class Sections"
      singular="Class section"
      idKey="class_section_id"
      service={sectionApi}
      describe={(r) => `${r.grade}-${r.section_name} (${r.academic_year})`}
      fields={[
        { name: 'grade', label: 'Grade', required: true, placeholder: 'e.g. 9' },
        { name: 'section_name', label: 'Section', required: true, placeholder: 'e.g. C' },
        { name: 'academic_year', label: 'Academic year', required: true, placeholder: '2026-27' },
        { name: 'capacity', label: 'Capacity', type: 'number', required: true },
        {
          name: 'attendance_threshold',
          label: 'Attendance threshold (%)',
          type: 'number',
          help: 'Optional. Defaults to 85 when left empty.',
        },
      ]}
      columns={[
        { label: 'Class', render: (r) => `${r.grade}-${r.section_name}` },
        { key: 'academic_year', label: 'Academic year' },
        { key: 'capacity', label: 'Capacity' },
        { key: 'enrolled_count', label: 'Enrolled' },
        {
          label: 'Seats left',
          render: (r) => (
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                r.seats_available > 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
              }`}
            >
              {r.seats_available > 0 ? r.seats_available : 'FULL'}
            </span>
          ),
        },
        { label: 'Threshold', render: (r) => `${r.attendance_threshold}%` },
      ]}
    />
  )
}