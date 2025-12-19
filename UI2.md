# Project Backend Analysis & UI Documentation

This document provides a detailed analysis of the backend services for the `projet-soa-université` to assist in generating the frontend (HTML/Tailwind CSS).

## Architecture Overview

The project follows a **Microservices Architecture** with an **API Gateway** acting as the single entry point.

- **API Gateway**: Running on port `8080`.
- **Auth Service** (Node.js): Port `4000`. Handles user authentication.
- **Student Service** (Node.js): Port `3002`. Manages student records.
- **Course Service** (Java/Spring Boot): Port `8082`. Manages courses (SOAP-based).
- **Note (Grade) Service**: Port `7000`. *Currently missing or empty.*

## API Gateway Routes

All requests should be sent to the API Gateway URL (e.g., `http://localhost:8080`).

| Route Prefix | Service | Description |
| :--- | :--- | :--- |
| `/v1/auth/**` | `auth-service` | Authentication endpoints |
| `/v1/students/**` | `student-service` | Student management endpoints |
| `/v1/courses/**` | `course-service` | Course management (SOAP) |
| `/v1/notes/**` | `note-service` | Note/Grade management |

---

## Service Details

### 1. Auth Service (Node.js)
**Base URL**: `http://localhost:8080/v1/auth`

#### Endpoints
- **POST** `/register`
    - Creates a new user.
- **POST** `/login`
    - Authenticates a user and returns a token.
- **POST** `/refresh`
    - Refreshes the access token.
- **POST** `/logout`
    - Logs out the user.
- **GET** `/me`
    - **Headers**: `Authorization: Bearer <token>`
    - Returns the current authenticated user's profile.

#### Data Model: User
```json
{
  "email": "string (unique)",
  "passwordHash": "string",
  "roles": ["string"] // e.g., ['student', 'admin', 'teacher']
}
```

---

### 2. Student Service (Node.js)
**Base URL**: `http://localhost:8080/v1/students`

#### Endpoints
- **POST** `/createStudent` (Admin only)
- **GET** `/AllStudents` (Admin, Teacher)
- **GET** `/SearchStudents` (Admin, Teacher)
- **GET** `/oneStudent/:id` (Admin, Teacher)
- **PUT** `/updateStudent/:id` (Admin)
- **DELETE** `/deleteStudent/:id` (Admin)
- **DELETE** `/deleteAllStudents` (Admin)

#### Data Model: Student
```json
{
  "nom": "string",
  "prenom": "string",
  "promotion": "string",
  "specialite": "string",
  "contacts": {
    "email": "string",
    "phone": "string"
  }
}
```

---

### 3. Course Service (Java Spring Boot - SOAP)
**Base URL**: `http://localhost:8080/v1/courses` (likely the endpoint for the SOAP envelope)

> **IMPORTANT**: This service uses **SOAP Web Services** (`@Endpoint` in Spring). It does not appear to have standard REST controllers.
> The frontend may need to send XML SOAP Envelopes to interact with this service, or a REST-to-SOAP adapter might be needed in the Gateway (not currently visible in configuration).

#### SOAP Operations
Namespace: `http://example.com/courseservice`

- **getCourse** (`getCourseRequest`)
    - Input: `id` (String)
    - Output: `Course` object
- **getAllCourses** (`getAllCoursesRequest`)
    - Input: (Empty/None)
    - Output: List of `Course`
- **addCourse** (`addCourseRequest`) (Admin only)
    - Input: `title`, `description`, `credits`
    - Output: `Course` object
- **deleteCourse** (`deleteCourseRequest`) (Admin only)
    - Input: `id`String
    - Output: Message

#### Data Model: Course
```java
public class Course {
    private Long id;
    private String title;
    private String description;
    private int credits;
}
```

---

### 4. Note / Grade Service
**Status**: **MISSING / EMPTY**
- The `grade-service` directory is empty.
- The Gateway routes `/v1/notes` to `note-service:7000`, but the code is not available for analysis.

---

## Frontend Integration Guidelines (for Claude)

1.  **Authentication**: Implement JWT handling. Store the token in LocalStorage/Cookies and attach it to the `Authorization` header for protected routes.
2.  **Role-Based Access**:
    - **Admin**: Can manage students (Create, Update, Delete) and Courses (Add, Delete).
    - **Teacher**: Can view students and courses.
    - **Student**: Can view courses (and presumably their own profile).
3.  **SOAP Handling**: Since `course-service` is SOAP, you might need to construct XML payloads in JavaScript:
    ```javascript
    const soapEnvelope = `
      <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                        xmlns:gs="http://example.com/courseservice">
         <soapenv:Header/>
         <soapenv:Body>
            <gs:getAllCoursesRequest/>
         </soapenv:Body>
      </soapenv:Envelope>
    `;
    // Send POST to /v1/courses with Content-Type: text/xml
    ```
4.  **UI Components (Tailwind CSS)**:
    - **Login/Register Page**: Forms with validation.
    - **Dashboard**: Sidebar for navigation (Students, Courses, Notes).
    - **Student List**: Table with actions (View, Edit, Delete).
    - **Course List**: Card grid or table.
    - **Course Form**: Modal or separate page.
