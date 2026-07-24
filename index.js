/**
 * Student Management API.
 * In-memory Express server. Data resets on restart.
 */
import express from "express";
import { v4 as uuid } from "uuid";

const PORT = 5000;
const app = express();
app.use(express.json());

/** In-memory student store. */
let students = [];

// =====================
// Helpers
// =====================

/**
 * Strips HTML tags and collapses whitespace.
 * Regex-based — not a full HTML sanitizer.
 * @param {unknown} input
 * @returns {string|null}
 */
const sanitizeInput = (input) => {
  if (!input || typeof input !== "string") return null;
  return input
    .replace(/<[^>]*>/g, "")
    .trim()
    .replace(/\s+/g, " ");
};

/**
 * Validates and sanitizes a student payload.
 * Required: firstName, lastName, gradeLevel, email.
 * @param {object} body
 * @returns {{ isValid: boolean, errors: string[], sanitizedData: object|null }}
 */
const validateStudentPayLoad = (body) => {
  const errors = [];
  const sanitized = {};

  if (!body || typeof body !== "object") {
    return {
      isValid: false,
      errors: ["Request body must be a non-empty object."],
      sanitizedData: null,
    };
  }

  const rawFirstName = body.firstName;
  if (
    !rawFirstName ||
    typeof rawFirstName !== "string" ||
    sanitizeInput(rawFirstName).length === 0
  ) {
    errors.push("First name is required and can not be empty");
  } else {
    sanitized.firstName = sanitizeInput(rawFirstName);
  }

  const rawLastName = body.lastName;
  if (
    !rawLastName ||
    typeof rawLastName !== "string" ||
    sanitizeInput(rawLastName).length === 0
  ) {
    errors.push("Last name is required and can not be empty");
  } else {
    sanitized.lastName = sanitizeInput(rawLastName);
  }

  const rawGradeLevel = body.gradeLevel;
  if (rawGradeLevel === undefined || isNaN(parseInt(rawGradeLevel))) {
    errors.push("Grade level is required and must be a valid number");
  } else {
    sanitized.gradeLevel = parseInt(rawGradeLevel);
  }

  const rawEmail = body.email;
  if (!rawEmail || typeof rawEmail !== "string") {
    errors.push("Email is required and cannot be empty");
  } else {
    const cleanedEmail = sanitizeInput(rawEmail);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(cleanedEmail)) {
      errors.push("Email format is invalid.");
    } else {
      sanitized.email = cleanedEmail;
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedData: errors.length === 0 ? sanitized : null,
  };
};

// =====================
// Routes
// =====================

/** POST /students — create a student. */
app.post("/students", (req, res) => {
  const body = req.body;
  try {
    const validated = validateStudentPayLoad(body);
    if (!validated.isValid) {
      return res
        .status(400)
        .json({ message: "Invalid student payload", errors: validated.errors });
    }
    const sanitized = validated.sanitizedData;
    const studentExists = students.some(
      (s) => s.email.toLowerCase() === sanitized.email.toLowerCase(),
    );
    if (studentExists) {
      return res
        .status(400)
        .json({ message: "Student with this email already exists" });
    }
    const newStudent = { id: uuid(), ...sanitized, createdAt: new Date() };
    students.push(newStudent);
    return res
      .status(201)
      .json({ message: "Student created successfully", student: newStudent });
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
});

/** GET /students — list all students. */
app.get("/students", (req, res) => {
  res.json({ data: students });
});

/** GET /students/:id — get a student by id. */
app.get("/students/:id", (req, res) => {
  const id = req.params.id;
  try {
    const student = students.find((s) => s.id === id);
    if (!student)
      return res.status(404).json({ message: "Student record not found" });
    res.json({ data: student });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
});

/** PATCH /students/:id — update a student. */
app.patch("/students/:id", (req, res) => {
  const id = req.params.id;
  const body = req.body;
  try {
    const studentIndex = students.findIndex((s) => s.id === id);
    if (studentIndex === -1)
      return res.status(404).json({ message: "Student record not found" });

    // PATCH supports partial updates — only validate fields that are present.
    const errors = [];
    const sanitized = {};
    let providedFields = 0;

    if (!body || typeof body !== "object") {
      return res.status(400).json({
        message: "Invalid student payload",
        errors: ["Request body must be a non-empty object."],
      });
    }

    if (body.firstName !== undefined) {
      providedFields++;
      const rawFirstName = body.firstName;
      if (
        !rawFirstName ||
        typeof rawFirstName !== "string" ||
        sanitizeInput(rawFirstName).length === 0
      ) {
        errors.push("First name cannot be empty");
      } else {
        sanitized.firstName = sanitizeInput(rawFirstName);
      }
    }

    if (body.lastName !== undefined) {
      providedFields++;
      const rawLastName = body.lastName;
      if (
        !rawLastName ||
        typeof rawLastName !== "string" ||
        sanitizeInput(rawLastName).length === 0
      ) {
        errors.push("Last name cannot be empty");
      } else {
        sanitized.lastName = sanitizeInput(rawLastName);
      }
    }

    if (body.gradeLevel !== undefined) {
      providedFields++;
      const rawGradeLevel = body.gradeLevel;
      if (isNaN(parseInt(rawGradeLevel))) {
        errors.push("Grade level must be a valid number");
      } else {
        sanitized.gradeLevel = parseInt(rawGradeLevel);
      }
    }

    if (body.email !== undefined) {
      providedFields++;
      const rawEmail = body.email;
      if (!rawEmail || typeof rawEmail !== "string") {
        errors.push("Email cannot be empty");
      } else {
        const cleanedEmail = sanitizeInput(rawEmail);
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!emailRegex.test(cleanedEmail)) {
          errors.push("Email format is invalid.");
        } else {
          sanitized.email = cleanedEmail;
        }
      }
    }

    if (providedFields === 0) {
      return res.status(400).json({
        message: "Invalid student payload",
        errors: ["At least one field must be provided to update."],
      });
    }

    if (errors.length > 0) {
      return res.status(400).json({
        message: "Invalid student payload",
        errors,
      });
    }
    if (sanitized.email) {
      const emailExists = students.some(
        (s, index) =>
          s.email.toLowerCase() === sanitized.email.toLowerCase() &&
          index !== studentIndex,
      );
      if (emailExists)
        return res
          .status(400)
          .json({ message: "Student with this email already exists" });
    }
    students[studentIndex] = {
      ...students[studentIndex],
      ...sanitized,
      updatedAt: new Date(),
    };
    return res.json({
      message: "Student updated successfully",
      student: students[studentIndex],
    });
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
});

/** DELETE /students/:id — remove a student. */
app.delete("/students/:id", (req, res) => {
  const id = req.params.id;
  try {
    const studentIndex = students.findIndex((s) => s.id === id);
    if (studentIndex === -1)
      return res.status(404).json({ message: "Student record not found" });
    const removedStudent = students[studentIndex];
    students.splice(studentIndex, 1);
    return res.json({
      message: "Student deleted successfully",
      data: removedStudent,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
});

// =====================
// 404 handler
// =====================

/** Catch-all for unknown routes. */
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// =====================
// Server
// =====================

app.listen(PORT, () => {
  console.log(`Student Management API listening on port ${PORT}`);
});
