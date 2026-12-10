# Academia – School Management System

A database-driven School Management System built as a semester project for *CS 341 – Database Systems* at the Institute of Business Administration (IBA), Karachi.

It manages students, enrollments, attendance, assessments, results and reports, with role-based logins for *Administrators, **Teachers* and *Department Heads*.

## Tech Stack

| Part | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Auth | JWT (login ID + password) |

## Features

- Student, teacher and department head management
- Class sections, subjects and school calendar
- Enrollments (new enrollment, status, parent contact, promote)
- Daily attendance (mark and history)
- Assessments, mark entry and academic results
- Dashboard and reports (attendance summary, low attendance, academic history and more)
- Auto-generated login ID and password for staff (shown once)

## Project Structure

text
SMS_proj/
├── backend/      Express API (controllers, routes, queries, auth)
├── frontend/     React app (Vite)
├── database/     SQL scripts (schema, seed data, tests, auth)
├── docs/         API_Documentation.md, Query_Catalogue.md
├── .env.example
└── README.md


## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or newer)
- [PostgreSQL](https://www.postgresql.org/) (with pgAdmin or psql)
- [VS Code](https://code.visualstudio.com/) (or any editor)

## Setup

### 1. Create the database

In pgAdmin or psql:

sql
CREATE DATABASE "Dbs_Project";


Then run the scripts in database/ *in this order*:

1. 01_schema.sql
2. 02_seed_data.sql
3. 04_app_enhancements.sql
4. 05_auth.sql
5. 03_database_tests.sql (optional, to verify the database)

### 2. Configure the backend

bash
cd backend
copy .env.example .env      # Windows (use: cp .env.example .env on Mac/Linux)


Open backend/.env and set your values:

env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=Dbs_Project
DB_USER=postgres
DB_PASSWORD=your_postgres_password
CORS_ORIGIN=http://localhost:5173
JWT_SECRET=any_long_random_string


> Never commit .env to GitHub. It is already listed in .gitignore.

### 3. Run the backend

In a VS Code terminal (Ctrl + ~):

bash
cd backend
npm install
npm run dev


Check it is working: open http://localhost:5000/api/health

### 4. Run the frontend

Open a *second* terminal (click the + in the terminal panel):

bash
cd frontend
npm install
npm run dev


Open the URL Vite prints, usually *http://localhost:5173*.

## Logging In

The administrator account is created by database/05_auth.sql:

| Role | ID | Password |
|---|---|---|
| Administrator | admin | 1234 |

This is a development default. Change it before sharing or deploying the project.

Teachers and Department Heads get their ID and password from the administrator: go to *Teachers* (or *Department Heads), then **Create login* or *New password*. The password is shown only once.

## Roles

| Role | Access |
|---|---|
| Administrator | Everything, including enrollments, class sections, subjects, calendar, teachers, department heads |
| Teacher | Dashboard, students, attendance, assessments and marks, results, reports |
| Department Head | Same as Teacher, but view-only for attendance and marks |

## Database Objects

- *Tables:* student, class_section, teacher, subject, enrollment, assessment, academic_result, school_day, attendance, app_user
- *Stored procedures:* record_attendance, save_academic_result, promote_student
- *Triggers:* trg_validate_academic_result, trg_validate_attendance_day, trg_validate_enrollment_capacity
- *Views:* vw_student_attendance, vw_low_attendance, vw_student_academic_history, vw_missing_attendance

## Documentation

- docs/API_Documentation.md – all API endpoints
- docs/Query_Catalogue.md – SQL queries used by the app

## Troubleshooting

| Problem | Fix |
|---|---|
| Dashboard says it could not load | Backend is not running. Start it with npm run dev in backend |
| password authentication failed | Wrong DB_PASSWORD in backend/.env |
| database "Dbs_Project" does not exist | Create the database (step 1) or fix DB_NAME |
| CORS error in the browser | CORS_ORIGIN must match the frontend URL exactly |
| Cannot sign in as admin | Run 05_auth.sql |