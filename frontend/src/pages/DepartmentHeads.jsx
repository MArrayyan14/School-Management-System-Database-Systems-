import StaffPage from '../components/common/StaffPage'

const FIELDS = [
  { name: 'first_name', label: 'First name', required: true },
  { name: 'last_name', label: 'Last name', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'contact_number', label: 'Contact number' },
  { name: 'department', label: 'Department', required: true, placeholder: 'e.g. Science' },
]

export default function DepartmentHeads() {
  return (
    <StaffPage
      kind="department-heads"
      title="Department Heads"
      singular="Department head"
      idKey="department_head_id"
      fields={FIELDS}
    />
  )
}
