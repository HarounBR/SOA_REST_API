# UI Integration and BFF Strategy

## 1. The Challenge: Mixed API Protocols

The university's SOA project uses a mix of API protocols:
- **REST (JSON):** Used by `auth-service` and `student-service`. This is easy for a web-based UI to consume using standard JavaScript `fetch`.
- **SOAP (XML):** Used by `course-service`. This is not browser-friendly and would require the UI to manually build and parse complex XML, which is impractical and error-prone.

A modern UI should not have to know about the different backend protocols. It should speak one consistent language: **REST with JSON**.

## 2. The Solution: API Gateway as a BFF

To solve this, the **API Gateway** will act as a **BFF (Backend for Frontend)**. It will be responsible for translating the UI's simple JSON requests into the complex SOAP requests that the `course-service` expects.

**Benefits:**
- **UI Simplicity:** The UI code remains clean. It only ever sends and receives simple JSON.
- **Centralized Logic:** The complexity of SOAP translation is isolated in the API Gateway, not scattered in the client-side code.
- **Decoupling:** The frontend is completely decoupled from the `course-service`'s implementation. If the `course-service` were ever migrated from SOAP to REST, the UI would not require any changes.

---

## 3. New Gateway Endpoints for Course Management

The UI will use the following new RESTful endpoints, which must be implemented in the API Gateway.

### Get All Courses
- **Endpoint:** `GET /api/courses`
- **UI Request Body:** None.
- **Gateway Action:** Creates and sends the following SOAP request to the `course-service`.
  ```xml
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                    xmlns:sch="http://example.com/courseservice">
     <soapenv:Header/>
     <soapenv:Body>
        <sch:getAllCoursesRequest/>
     </soapenv:Body>
  </soapenv:Envelope>
  ```
- **UI Response Body (200 OK):** A JSON array of course objects.
  ```json
  [
      {
          "id": "1",
          "title": "Introduction to SOA",
          "description": "Learning about Service-Oriented Architecture",
          "credits": 4
      },
      {
          "id": "2",
          "title": "Web Development",
          "description": "Building modern web applications",
          "credits": 3
      }
  ]
  ```

### Get a Single Course
- **Endpoint:** `GET /api/courses/{id}`
- **UI Request Body:** None.
- **Gateway Action:** Creates and sends a SOAP request with the course ID.
  ```xml
  <soapenv:Envelope ...>
     <soapenv:Body>
        <sch:getCourseRequest>
           <sch:id>{id}</sch:id>
        </sch:getCourseRequest>
     </soapenv:Body>
  </soapenv:Envelope>
  ```
- **UI Response Body (200 OK):** A single JSON course object.
  ```json
  {
      "id": "1",
      "title": "Introduction to SOA",
      "description": "Learning about Service-Oriented Architecture",
      "credits": 4
  }
  ```

### Add a New Course
- **Endpoint:** `POST /api/courses`
- **UI Request Body:** A JSON object representing the new course.
  ```json
  {
      "title": "Database Systems",
      "description": "Fundamentals of SQL and NoSQL",
      "credits": 3
  }
  ```
- **Gateway Action:** Creates and sends a SOAP request with the new course data.
  ```xml
  <soapenv:Envelope ...>
     <soapenv:Body>
        <sch:addCourseRequest>
           <sch:title>Database Systems</sch:title>
           <sch:description>Fundamentals of SQL and NoSQL</sch:description>
           <sch:credits>3</sch:credits>
        </sch:addCourseRequest>
     </soapenv:Body>
  </soapenv:Envelope>
  ```
- **UI Response Body (201 Created):** The newly created course object, including its database-generated ID.
  ```json
  {
      "id": "3",
      "title": "Database Systems",
      "description": "Fundamentals of SQL and NoSQL",
      "credits": 3
  }
  ```

### Delete a Course
- **Endpoint:** `DELETE /api/courses/{id}`
- **UI Request Body:** None.
- **Gateway Action:** Creates and sends a SOAP request to delete the course by its ID.
  ```xml
  <soapenv:Envelope ...>
     <soapenv:Body>
        <sch:deleteCourseRequest>
           <sch:id>{id}</sch:id>
        </sch:deleteCourseRequest>
     </soapenv:Body>
  </soapenv:Envelope>
  ```
- **UI Response Body (200 OK):** A success message.
  ```json
  {
      "message": "Course deleted successfully"
  }
  ```
---

## 4. Example Workflow: Adding a New Course

1.  **UI:** A user fills a form and clicks "Save". The JavaScript sends a `fetch` request:
    - `POST /api/courses`
    - Body: `{ "title": "New Course", ... }`
2.  **API Gateway:** Receives the JSON. It finds a route that matches this endpoint and triggers its translation logic. It builds the SOAP `<addCourseRequest>` XML string.
3.  **API Gateway -> Course Service:** The Gateway sends the XML request to the internal `course-service`.
4.  **Course Service:** Processes the SOAP request, saves the new course to the MySQL database, and returns a SOAP `<addCourseResponse>` containing the full course data (including the new ID) in XML format.
5.  **API Gateway:** Receives the XML response. It parses the XML, extracts the course data, and transforms it into a clean JSON object.
6.  **Gateway -> UI:** The Gateway sends a `201 Created` HTTP response back to the UI with the final JSON object in the body.
7.  **UI:** The `fetch` promise resolves, and the JavaScript code receives the final JSON, ready to be used to update the page.

## 5. Summary

This BFF strategy provides a clean separation of concerns. The frontend team can build a modern, responsive UI using a simple and consistent REST API, while the backend team handles the complexity of the underlying microservice architecture.
