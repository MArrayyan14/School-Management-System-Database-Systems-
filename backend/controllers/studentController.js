import pool from "../config/db.js";

// GET /api/students
export const getStudents = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM student
      ORDER BY student_id ASC
    `);

    res.status(200).json({
      status: "success",
      count: result.rowCount,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get students error:", error.message);
    res.status(500).json({
      status: "error",
      message: "Failed to retrieve students",
    });
  }
};

// GET /api/students/:id
export const getStudentById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "SELECT * FROM student WHERE student_id = $1",
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        status: "error",
        message: "Student not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Get student error:", error.message);
    res.status(500).json({
      status: "error",
      message: "Failed to retrieve student",
    });
  }
};

// POST /api/students
export const createStudent = async (req, res) => {
  try {
    const {
      registration_no,
      first_name,
      last_name,
      date_of_birth,
      gender,
      admission_date,
      guardian_name,
      guardian_contact,
    } = req.body;

    if (
      !registration_no ||
      !first_name ||
      !last_name ||
      !guardian_name ||
      !guardian_contact
    ) {
      return res.status(400).json({
        status: "error",
        message: "Please provide all required student fields",
      });
    }

    const result = await pool.query(
      `INSERT INTO student
       (registration_no, first_name, last_name, date_of_birth,
        gender, admission_date, guardian_name, guardian_contact)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6, CURRENT_DATE), $7, $8)
       RETURNING *`,
      [
        registration_no,
        first_name,
        last_name,
        date_of_birth || null,
        gender || null,
        admission_date || null,
        guardian_name,
        guardian_contact,
      ]
    );

    res.status(201).json({
      status: "success",
      message: "Student created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Create student error:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        status: "error",
        message: "Registration number already exists",
      });
    }

    if (error.code === "23514") {
      return res.status(400).json({
        status: "error",
        message: "Invalid student field value",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Failed to create student",
    });
  }
};

// PUT /api/students/:id
export const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      registration_no,
      first_name,
      last_name,
      date_of_birth,
      gender,
      admission_date,
      guardian_name,
      guardian_contact,
    } = req.body;

    if (
      !registration_no ||
      !first_name ||
      !last_name ||
      !guardian_name ||
      !guardian_contact
    ) {
      return res.status(400).json({
        status: "error",
        message: "Please provide all required student fields",
      });
    }

    const result = await pool.query(
      `UPDATE student
       SET registration_no = $1,
           first_name = $2,
           last_name = $3,
           date_of_birth = $4,
           gender = $5,
           admission_date = $6,
           guardian_name = $7,
           guardian_contact = $8
       WHERE student_id = $9
       RETURNING *`,
      [
        registration_no,
        first_name,
        last_name,
        date_of_birth || null,
        gender || null,
        admission_date || null,
        guardian_name,
        guardian_contact,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        status: "error",
        message: "Student not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Student updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Update student error:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        status: "error",
        message: "Registration number already exists",
      });
    }

    if (error.code === "23514") {
      return res.status(400).json({
        status: "error",
        message: "Invalid student field value",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Failed to update student",
    });
  }
};

// DELETE /api/students/:id
export const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "DELETE FROM student WHERE student_id = $1 RETURNING student_id",
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        status: "error",
        message: "Student not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Student deleted successfully",
    });
  } catch (error) {
    console.error("Delete student error:", error.message);

    if (error.code === "23503") {
      return res.status(409).json({
        status: "error",
        message: "Cannot delete this student because enrollment records exist",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Failed to delete student",
    });
  }
};