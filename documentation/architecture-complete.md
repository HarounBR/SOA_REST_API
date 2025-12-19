# SOA University - Complete Architecture with gRPC

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser / Frontend                        │
│                     (HTML + Tailwind + JS)                       │
│                         Port: 3000                               │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         │ HTTP/JSON (REST)
                         │ HTTP/XML (SOAP)
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                   API Gateway (Spring Cloud)                     │
│                         Port: 8080                               │
│  Features: Routing, CORS, HTTP/2, gRPC Support                  │
└──┬──────────┬─────────┬──────────┬────────────────────────────┬─┘
   │          │         │          │                            │
   │ REST     │ REST    │ SOAP     │ gRPC (native)             │ REST
   │          │         │          │                            │
   ▼          ▼         ▼          ▼                            ▼
┌──────┐  ┌────────┐ ┌────────┐ ┌─────────────┐  ┌────────────────┐
│ Auth │  │Student │ │Course  │ │Grade Service│  │Grade (wrapper) │
│Service│ │Service │ │Service │ │   (gRPC)    │  │     (REST)     │
│      │  │        │ │        │ │             │  │                │
│ 4000 │  │ 3002   │ │ 8082   │ │    7000     │  │     7001       │
└──┬───┘  └───┬────┘ └───┬────┘ └──────┬──────┘  └────────┬───────┘
   │          │          │              │                   │
   │          │          │              │                   │
   │          │          │              │                   │
   ▼          ▼          ▼              ▼                   │
┌─────────────────┐  ┌──────────────────────────────────────┘
│    MongoDB      │  │         MySQL                        │
│   Port: 27017   │  │      Port: 3306                      │
│                 │  │                                      │
│  Collections:   │  │    Tables:                          │
│  - users        │  │    - courses                        │
│  - students     │  │                                      │
│  - grades       │  │                                      │
└─────────────────┘  └──────────────────────────────────────┘
```

---

## Protocol Distribution

| Service | Technology | Protocol | Data Format | Port | Database |
|---------|-----------|----------|-------------|------|----------|
| **Auth** | Node.js + Express | REST | JSON | 4000 | MongoDB |
| **Student** | Node.js + Express | REST | JSON | 3002 | MongoDB |
| **Course** | Spring Boot | SOAP | XML | 8082 | MySQL |
| **Grade (gRPC)** | Spring Boot | gRPC | Protobuf | 7000 | MongoDB |
| **Grade (REST)** | Spring Boot | REST | JSON | 7001 | MongoDB |
| **API Gateway** | Spring Cloud | All | All | 8080 | - |

---

## Communication Flow Examples

### Example 1: Get Student Grades (via REST)
```
Frontend → Gateway → Grade Service (REST wrapper)
   ↓
1. POST http://localhost:8080/v1/grades/student/123
2. Gateway routes to http://grade-service:7001/student/123
3. REST controller calls internal gRPC service
4. Returns JSON response
```

### Example 2: Add Grade (via gRPC)
```
Backend Service → Gateway → Grade Service (gRPC)
   ↓
1. gRPC call to gateway:8080
2. Gateway routes to grpc://grade-service:7000
3. Native gRPC communication (binary, fast)
4. Returns Protobuf response
```

### Example 3: Calculate Average (streaming)
```
Admin Dashboard → Gateway → Grade Service (gRPC stream)
   ↓
1. Opens bidirectional stream
2. Sends multiple student IDs
3. Receives real-time average calculations
4. Stream closes when complete
```

---

## API Endpoints Summary

### Auth Service (REST)
- `POST /v1/auth/register`
- `POST /v1/auth/login`
- `POST /v1/auth/refresh`
- `GET /v1/auth/me`

### Student Service (REST)
- `GET /v1/students/AllStudents`
- `POST /v1/students/createStudent`
- `GET /v1/students/oneStudent/:id`
- `PUT /v1/students/updateStudent/:id`
- `DELETE /v1/students/deleteStudent/:id`

### Course Service (SOAP)
- `getCourse(id)`
- `getAllCourses()`
- `addCourse(title, description, credits)`
- `deleteCourse(id)`

### Grade Service (gRPC)
- `GetGrade(id)`
- `GetStudentGrades(studentId)`
- `GetCourseGrades(courseId)`
- `AddGrade(studentId, courseId, value)`
- `UpdateGrade(id, value)`
- `DeleteGrade(id)`
- `CalculateStudentAverage(studentId)`
- `StreamGrades()` - Server streaming

### Grade Service (REST wrapper)
- `GET /v1/grades/student/:studentId`
- `GET /v1/grades/course/:courseId`
- `POST /v1/grades`
- `PUT /v1/grades/:id`
- `DELETE /v1/grades/:id`
- `GET /v1/grades/average/:studentId`

---

## Authentication Flow

```
1. User Login
   └─→ POST /v1/auth/login
       └─→ Returns: { accessToken, refreshToken, roles }

2. Subsequent Requests
   └─→ Headers: { Authorization: "Bearer <accessToken>" }
       │
       ├─→ REST Services: JWT in header
       ├─→ SOAP Service: JWT in header (converted by gateway)
       └─→ gRPC Service: JWT in metadata

3. Token Expiry (401)
   └─→ Auto-refresh using refreshToken
       └─→ POST /v1/auth/refresh
           └─→ Returns new accessToken
```

---

## Security Layers

```
┌─────────────────────────────────────────────┐
│          API Gateway (Port 8080)             │
│  Layer 1: CORS, Rate Limiting, HTTP/2        │
└──────────────────┬──────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────┐
│          Service Layer Security              │
│  Layer 2: JWT Validation                     │
│          - REST: @PreAuthorize               │
│          - SOAP: JwtAuthenticationFilter     │
│          - gRPC: JwtAuthInterceptor          │
└──────────────────┬──────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────┐
│       Role-Based Access Control              │
│  Layer 3: RBAC                               │
│          - ADMIN: Full access                │
│          - TEACHER: Read students/courses    │
│          - STUDENT: Read own data            │
└─────────────────────────────────────────────┘
```

---

## Performance Characteristics

| Aspect | REST | SOAP | gRPC |
|--------|------|------|------|
| **Payload Size** | Medium | Large | Small |
| **Speed** | Fast | Slow | Very Fast |
| **Browser Support** | Native | Via Proxy | Via gRPC-Web |
| **Human Readable** | Yes | Yes | No |
| **Tooling** | Excellent | Good | Growing |
| **Best For** | CRUD, Public APIs | Enterprise, Legacy | Microservices, Real-time |

---

## Development Workflow

### 1. Start Services
```bash
cd Docker
docker-compose up --build
```

### 2. Test Authentication
```bash
# Register
curl -X POST http://localhost:8080/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@univ.tn","password":"admin123","roles":["admin"]}'

# Login
TOKEN=$(curl -X POST http://localhost:8080/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@univ.tn","password":"admin123"}' \
  | jq -r '.accessToken')
```

### 3. Test REST Service
```bash
curl http://localhost:8080/v1/students/AllStudents \
  -H "Authorization: Bearer $TOKEN"
```

### 4. Test SOAP Service
```bash
curl -X POST http://localhost:8080/v1/courses \
  -H "Content-Type: text/xml" \
  -H "Authorization: Bearer $TOKEN" \
  -d '<?xml version="1.0"?>
      <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                        xmlns:gs="http://example.com/courseservice">
         <soapenv:Body>
            <gs:getAllCoursesRequest/>
         </soapenv:Body>
      </soapenv:Envelope>'
```

### 5. Test gRPC Service (once implemented)
```bash
grpcurl -plaintext \
  -H "authorization: Bearer $TOKEN" \
  -d '{"studentId": "123"}' \
  localhost:7000 university.grade.GradeService/GetStudentGrades
```

---

## Conclusion

This architecture demonstrates:
✅ **3 protocols** (REST, SOAP, gRPC)  
✅ **2 databases** (MongoDB, MySQL)  
✅ **2 languages** (Node.js, Java)  
✅ **Microservices** best practices  
✅ **Security** (JWT, RBAC)  
✅ **Scalability** (Containerization)  
✅ **Modern UI** (Responsive, Glassmorphism)  

Perfect for understanding **Service-Oriented Architecture** in practice! 🎓
