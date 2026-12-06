import StaffPage from '../components/common/StaffPage'

const FIELDS = [
  { name: 'first_name', label: 'First name', required: true },
  { name: 'last_name', label: 'Last name', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'contact_number', label: 'Contact number' },
]

export default function Teachers() {
  return (
    <StaffPage
      kind="teachers"
      title="Teachers"
      singular="Teacher"
      idKey="teacher_id"
      fields={FIELDS}
    />
  )
}
