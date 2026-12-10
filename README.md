# School Management System

A database-driven School Management System developed as a semester project for **CS 341 – Database Systems** at the Institute of Business Administration (IBA), Karachi.

The system is designed to manage student academic records, enrollments, attendance, assessments, and other day-to-day school operations through a web-based application.

## Project Overview

The School Management System provides a centralized platform for managing school information and academic activities. It combines a PostgreSQL relational database with a Node.js and Express backend and a React frontend.

The project focuses on database concepts and their practical implementation, including:
- Relational database design and constraints
- CRUD operations
- SQL views
- Stored procedures
- Database triggers
- Data validation and integrity
- Backend API development
- Frontend and backend integration

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| API Testing | Postman |
| Version Control | Git and GitHub |

## Main Features and Modules

The application includes the following modules:

- **Student Management:** Maintain student records and profile information.
- **Class and Section Management:** Manage class sections and their details.
- **Enrollment Management:** Handle student enrollments and class assignments.
- **Teacher Management:** Maintain teacher records.
- **Subject Management:** Manage subjects offered by the school.
- **Assessment Management:** Create and manage academic assessments.
- **Academic Results:** Record and manage students' assessment results.
- **Attendance Management:** Record and monitor student attendance.
- **School Calendar:** Manage school days and attendance dates.
- **Dashboard and Reports:** Display school statistics and provide academic and attendance information.

## Database Implementation

The PostgreSQL database is named `Dbs_Project`.

The database includes the following main tables:

- `student`
- `class_section`
- `teacher`
- `subject`
- `enrollment`
- `assessment`
- `academic_result`
- `school_day`
- `attendance`

Additional database objects support data validation, reporting, and business rules.

### Stored Procedures

The database implements three stored procedures:

- `record_attendance`
- `save_academic_result`
- `promote_student`

### Triggers

Three triggers enforce important business rules:

- `trg_validate_academic_result`
- `trg_validate_attendance_day`
- `trg_validate_enrollment_capacity`

### Views

The database includes four views:

- `vw_student_attendance`
- `vw_low_attendance`
- `vw_student_academic_history`
- `vw_missing_attendance`

A partial unique index also helps ensure that a student cannot have more than one active enrollment.

## Project Structure

The repository is organized into the following main directories:

```text
School-Management-System-Database-Systems/
│
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── queries/
│   ├── routes/
│   ├── scripts/
│   └── utils/
│
├── frontend/
│   └── React application
│
├── database/
│   ├── 01_schema.sql
│   ├── 02_seed_data.sql
│   ├── 03_database_tests.sql
│   └── 04_app_enhancements.sql
│
├── docs/
│   ├── API_Documentation.md
│   └── Query_Catalogue.md
│
├── .env.example
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/)
- [PostgreSQL](https://www.postgresql.org/)
- [Git](https://git-scm.com/)
- A code editor such as [Visual Studio Code](https://code.visualstudio.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/MArrayyan14/School-Management-System-Database-Systems-.git
cd School-Management-System-Database-Systems-
```

### 2. Set Up the Database

Create a PostgreSQL database named:

```sql
CREATE DATABASE "Dbs_Project";
```

Execute the SQL scripts in the appropriate order:

1. `database/01_schema.sql`
2. `database/02_seed_data.sql`
3. `database/04_app_enhancements.sql`
4. `database/03_database_tests.sql`

Run the scripts using pgAdmin or the PostgreSQL command-line tools.

### 3. Configure the Backend

Navigate to the backend directory:

```bash
cd backend
npm install
npm run dev
```

The backend health endpoint is:

```text
GET http://localhost:5000/api/health
```

A successful response confirms that the backend and PostgreSQL database are connected.

### 4. Run the Frontend

Open a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite will provide a local development URL, typically:

```text
http://localhost:5173
```

## Testing

The project includes SQL database tests to verify database behavior and constraints.

Backend API endpoints were also tested using Postman.

The database testing script is:

```text
database/03_database_tests.sql
```

## Documentation

Additional project documentation is available in the `docs/` directory:

- `API_Documentation.md` – Backend API endpoint documentation.
- `Query_Catalogue.md` – Catalogue of important database queries.

## Team

**Institute of Business Administration (IBA), Karachi**

**Course:** CS 341 – Database Systems  
**Project:** School Management System

**Team Members:**
- Muhammad Arrayyan Asad
- Sana Shakeel

## Academic Project

This application was developed as part of the CS 341 Database Systems course. It demonstrates the practical application of relational database concepts, SQL programming, backend development, and frontend integration in a school management scenario.
