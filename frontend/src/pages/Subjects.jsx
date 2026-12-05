import CrudPage from '../components/common/CrudPage'
import { subjectApi } from '../services/masterDataService'

export default function Subjects() {
  return (
    <CrudPage
      title="Subjects"
      singular="Subject"
      idKey="subject_id"
      service={subjectApi}
      searchable
      searchPlaceholder="Search code or name"
      describe={(r) => `${r.subject_code} — ${r.subject_name}`}
      fields={[
        { name: 'subject_code', label: 'Subject code', required: true, placeholder: 'e.g. MTH101' },
        { name: 'subject_name', label: 'Subject name', required: true, placeholder: 'e.g. Mathematics' },
      ]}
      columns={[
        { key: 'subject_code', label: 'Code' },
        { key: 'subject_name', label: 'Name' },
      ]}
    />
  )
}