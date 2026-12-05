import CrudPage from '../components/common/CrudPage'
import { teacherApi } from '../services/masterDataService'

export default function Teachers() {
  return (
    <CrudPage
      title="Teachers"
      singular="Teacher"
      idKey="teacher_id"
      service={teacherApi}
      searchable
      searchPlaceholder="Search name or email"
      describe={(r) => `${r.first_name} ${r.last_name}`}
      fields={[
        { name: 'first_name', label: 'First name', required: true },
        { name: 'last_name', label: 'Last name', required: true },
        { name: 'email', label: 'Email', type: 'email', required: true },
        { name: 'contact_number', label: 'Contact number' },
      ]}
      columns={[
        { label: 'Name', render: (r) => `${r.first_name} ${r.last_name}` },
        { key: 'email', label: 'Email' },
        { key: 'contact_number', label: 'Contact' },
      ]}
    />
  )
}