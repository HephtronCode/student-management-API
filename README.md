# Student Management API

A simple RESTful API for managing student records, built with **Express 5** and **Node.js**. Data is stored in memory, so the store resets whenever the server restarts.

---

## Tech Stack

- **Node.js** (ES Modules)
- **Express 5** — HTTP server and routing
- **uuid** — unique student IDs
- **nodemon** — dev-time auto-reload

---

## Getting Started

### Prerequisites

- Node.js **v18+** (required for native ESM and Express 5)

### Installation

```bash
npm install
```

### Running the server

```bash
# Development (auto-reloads on file changes)
npm run dev

# Production
node index.js
```

The server starts on `http://localhost:5000` by default.

---

## API Reference

Base URL: `http://localhost:5000`

All request and response bodies are JSON.

### Student Object

| Field        | Type   | Description                                  |
| ------------ | ------ | -------------------------------------------- |
| `id`         | string | Auto-generated UUID                          |
| `firstName`  | string | Sanitized first name                         |
| `lastName`   | string | Sanitized last name                          |
| `gradeLevel` | number | Integer grade level                          |
| `email`      | string | Validated, unique email                      |
| `createdAt`  | string | ISO timestamp (set on create)                |
| `updatedAt`  | string | ISO timestamp (set on update, if applicable) |

---

### Endpoints

| Method | Endpoint        | Description                            |
| ------ | --------------- | -------------------------------------- |
| POST   | `/students`     | Create a new student                   |
| GET    | `/students`     | List all students                      |
| GET    | `/students/:id` | Get a single student by ID             |
| PATCH  | `/students/:id` | Update one or more fields of a student |
| DELETE | `/students/:id` | Remove a student                       |

---

### 1. Create a student

`POST /students`

**Request body**

```json
{
  "firstName": "Ada",
  "lastName": "Lovelace",
  "gradeLevel": 10,
  "email": "ada.lovelace@example.com"
}
```

**Responses**

| Status | When                               |
| ------ | ---------------------------------- |
| `201`  | Student created successfully       |
| `400`  | Invalid payload or duplicate email |

**Example success**

```json
{
  "message": "Student created successfully",
  "student": {
    "id": "b8826a99-1022-4ad3-9125-bd6274092609",
    "firstName": "Ada",
    "lastName": "Lovelace",
    "gradeLevel": 10,
    "email": "ada.lovelace@example.com",
    "createdAt": "2026-07-24T00:24:40.863Z"
  }
}
```

---

### 2. List all students

`GET /students`

**Response** `200`

```json
{
  "data": [
    /* array of student objects */
  ]
}
```

---

### 3. Get a student by ID

`GET /students/:id`

**Responses**

| Status | When                    |
| ------ | ----------------------- |
| `200`  | Student found           |
| `404`  | No student with that ID |

**Example success**

```json
{
  "data": {
    "id": "b8826a99-1022-4ad3-9125-bd6274092609",
    "firstName": "Ada",
    "lastName": "Lovelace",
    "gradeLevel": 10,
    "email": "ada.lovelace@example.com",
    "createdAt": "2026-07-24T00:24:40.863Z"
  }
}
```

---

### 4. Update a student

`PATCH /students/:id`

Supports **partial updates** — only include the fields you want to change. Provided fields are validated; omitted fields are left untouched.

**Request body (any subset of these fields)**

```json
{
  "firstName": "Augusta",
  "lastName": "King",
  "gradeLevel": 11,
  "email": "augusta@example.com"
}
```

**Responses**

| Status | When                                             |
| ------ | ------------------------------------------------ |
| `200`  | Student updated successfully                     |
| `400`  | No fields provided, or provided field is invalid |
| `404`  | No student with that ID                          |

**Example success**

```json
{
  "message": "Student updated successfully",
  "student": {
    "id": "b8826a99-1022-4ad3-9125-bd6274092609",
    "firstName": "Augusta",
    "lastName": "Lovelace",
    "gradeLevel": 10,
    "email": "ada.lovelace@example.com",
    "createdAt": "2026-07-24T00:24:40.863Z",
    "updatedAt": "2026-07-24T00:25:14.462Z"
  }
}
```

---

### 5. Delete a student

`DELETE /students/:id`

**Responses**

| Status | When                                                  |
| ------ | ----------------------------------------------------- |
| `200`  | Student removed; response includes the deleted record |
| `404`  | No student with that ID                               |

**Example success**

```json
{
  "message": "Student deleted successfully",
  "data": {
    /* the deleted student object */
  }
}
```

---

### Unknown routes

Any request to a route that does not exist returns `404` with JSON (not HTML):

```json
{ "message": "Route not found" }
```

---

## Validation Rules

The API validates and sanitizes input on every `POST` and `PATCH` request.

| Field        | Rule                                                            |
| ------------ | --------------------------------------------------------------- |
| `firstName`  | Required on POST; must be a non-empty string after sanitization |
| `lastName`   | Required on POST; must be a non-empty string after sanitization |
| `gradeLevel` | Required on POST; must coerce to a finite integer               |
| `email`      | Required on POST; must match `something@something.something`    |

**Sanitization**

- HTML tags are stripped from string fields.
- Whitespace is trimmed and collapsed to single spaces.
- Email comparison is **case-insensitive** for uniqueness checks.

**Example validation error (400)**

```json
{
  "message": "Invalid student payload",
  "errors": [
    "First name is required and can not be empty",
    "Email format is invalid."
  ]
}
```

---

## Example Workflow

```bash
# Create a student
curl -X POST http://localhost:5000/students \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Ada",
    "lastName": "Lovelace",
    "gradeLevel": 10,
    "email": "ada@example.com"
  }'

# List all students
curl http://localhost:5000/students

# Get one student (replace ID)
curl http://localhost:5000/students/<id>

# Update a single field
curl -X PATCH http://localhost:5000/students/<id> \
  -H "Content-Type: application/json" \
  -d '{ "gradeLevel": 11 }'

# Delete a student
curl -X DELETE http://localhost:5000/students/<id>
```

---

## Project Structure

```
student-management-API/
├── index.js        # Express app, routes, validation
├── package.json    # Dependencies and scripts
├── README.md       # You are here
```

---

## Notes & Limitations

- **In-memory storage only** — all data is lost on server restart. Swap the `students` array for a real database (PostgreSQL, MongoDB, SQLite, etc.) for persistence.
- **No authentication** — every endpoint is publicly accessible. Add auth middleware (JWT, sessions, etc.) before exposing this to the internet.
- **No rate limiting** — suitable for local development; add `express-rate-limit` for production.
- **Single-process state** — running multiple workers will give each its own store.

---

## Scripts

| Script          | Purpose                                  |
| --------------- | ---------------------------------------- |
| `npm run dev`   | Start the server with `nodemon` watching |
| `node index.js` | Start the server once                    |
