// Builds docs/SQL_QUERY_CATALOG.md and docs/sql_catalog.json straight from
// backend/queries/*.js, so the documentation can never drift from the code.
//   npm run catalog
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { allQueries } from '../queries/index.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const docsDir = path.resolve(here, '../docs')
fs.mkdirSync(docsDir, { recursive: true })

const PAGE_ORDER = [
  'Dashboard', 'Dashboard / Settings', 'Students', 'Enrollments', 'Attendance',
  'Subjects', 'Assessments', 'Academic Results', 'Reports',
  'Class Sections', 'Teachers', 'Settings',
]
const rank = (page) => {
  const i = PAGE_ORDER.indexOf(page)
  return i === -1 ? PAGE_ORDER.length : i
}

const queries = [...allQueries].sort(
  (a, b) => rank(a.page) - rank(b.page) || a.id.localeCompare(b.id))

const byPage = new Map()
for (const q of queries) {
  if (!byPage.has(q.page)) byPage.set(q.page, [])
  byPage.get(q.page).push(q)
}

let md = '# SQL Query Catalogue\n\n'
md += `Generated from \`backend/queries/*.js\` — ${queries.length} queries. `
md += 'Every query is parameterised (`$1`, `$2` ...) so user input never reaches the SQL text.\n\n'
md += '| ID | Page | Endpoint | Uses |\n|---|---|---|---|\n'
for (const q of queries) {
  md += `| ${q.id} | ${q.page} | \`${q.endpoint}\` | ${q.uses ?? ''} |\n`
}
for (const [page, list] of byPage) {
  md += `\n---\n\n## ${page}\n`
  for (const q of list) {
    md += `\n### ${q.id}\n\n`
    md += `**Purpose:** ${q.purpose}\n\n`
    md += `**Endpoint:** \`${q.endpoint}\`\n\n`
    if (q.uses) md += `**Database objects:** ${q.uses}\n\n`
    md += '```sql\n' + q.sql.trim() + '\n```\n'
  }
}

fs.writeFileSync(path.join(docsDir, 'SQL_QUERY_CATALOG.md'), md)
fs.writeFileSync(path.join(docsDir, 'sql_catalog.json'), JSON.stringify(queries, null, 2))
console.log(`Wrote ${queries.length} queries to docs/SQL_QUERY_CATALOG.md and docs/sql_catalog.json`)
