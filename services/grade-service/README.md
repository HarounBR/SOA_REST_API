# Grade Service (gRPC + REST)

## Overview
This service manages student grades using **gRPC** protocol for high-performance microservice communication, with a **REST wrapper** for browser compatibility.

## 🚀 Features
- ✅ **gRPC Service** on port 7000
- ✅ **REST API** on port 7001 (for frontend)
- ✅ **JWT Authentication** with role-based access
- ✅ **MongoDB** for data persistence
- ✅ **Protocol Buffers** for type-safe communication
- ✅ **Dual interface** - one service, two protocols!

## 📋 Technologies
- Java 17
- Spring Boot 3.2.0
- gRPC 1.59.0
- MongoDB
- Protocol Buffers
- Docker

## 🔧 Local Development

### Prerequisites
- Java 17+
- Maven 3.6+
- MongoDB running on port 27017

### Build
```bash
mvn clean install
```

### Run
```bash
mvn spring-boot:run
```

## 🐳 Docker Deployment

```bash
docker build -t grade-service .
docker run -p 7000:7000 -p 7001:7001 grade-service
```

## 📡 API Endpoints

### gRPC (Port 7000)
- `GetGrade(id)` - Get single grade
- `GetStudentGrades(studentId)` - Get all grades for a student
- `GetCourseGrades(courseId)` - Get all grades for a course
- `AddGrade(request)` - Add new grade (ADMIN/TEACHER only)
- `UpdateGrade(id, value)` - Update grade (ADMIN/TEACHER only)
- `DeleteGrade(id)` - Delete grade (ADMIN only)
- `CalculateStudentAverage(studentId)` - Calculate average
- `GetAllGrades()` - Get all grades (ADMIN/TEACHER only)

### REST (Port 7001)
- `GET /api/grades` - Get all grades
- `GET /api/grades/{id}` - Get grade by ID
- `GET /api/grades/student/{studentId}` - Get student grades
- `GET /api/grades/course/{courseId}` - Get course grades
- `POST /api/grades` - Add new grade
- `PUT /api/grades/{id}` - Update grade
- `DELETE /api/grades/{id}` - Delete grade
- `GET /api/grades/average/{studentId}` - Calculate average

## 🔐 Authentication

All endpoints require JWT token in metadata/header:

### gRPC
```
authorization: Bearer <token>
```

### REST
```
Authorization: Bearer <token>
```

## 🧪 Testing with grpcurl

```bash
# Install grpcurl
brew install grpcurl  # macOS
# or
go install github.com/fullstorydev/grpcurl/cmd/grpcurl@latest

# List services
grpcurl -plaintext localhost:7000 list

# Call method
grpcurl -plaintext \
  -H "authorization: Bearer YOUR_TOKEN" \
  -d '{"studentId": "123"}' \
  localhost:7000 university.grade.GradeService/GetStudentGrades
```

## 🧪 Testing with curl (REST)

```bash
# Get student grades
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:7001/api/grades/student/123

# Add grade
curl -X POST \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "studentId": "123",
    "courseId": "456",
    "value": 18.5,
    "semester": "S1",
    "academicYear": "2024-2025"
  }' \
  http://localhost:7001/api/grades
```

## 📊 Data Model

```json
{
  "id": "string",
  "studentId": "string",
  "courseId": "string",
  "value": "number (0-20)",
  "semester": "string",
  "academicYear": "string",
  "createdBy": "string",
  "date": "string",
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

## 🔒 Role-Based Access Control

| Operation | Student | Teacher | Admin |
|-----------|---------|---------|-------|
| View Own Grades | ✅ | ✅ | ✅ |
| View All Grades | ❌ | ✅ | ✅ |
| Add Grade | ❌ | ✅ | ✅ |
| Update Grade | ❌ | ✅ | ✅ |
| Delete Grade | ❌ | ❌ | ✅ |

## 📝 Proto File

The service is defined in `src/main/proto/grade.proto`. After modifying, regenerate Java classes:

```bash
mvn clean compile
```

## 🌐 Integration with API Gateway

The API Gateway routes to both interfaces:

- `grpc://grade-service:7000` - Native gRPC
- `http://grade-service:7001` - REST wrapper

## 🎯 Why gRPC?

1. **Performance**: 5-10x faster than REST/JSON
2. **Type Safety**: Protocol Buffers provide strong typing
3. **Streaming**: Supports bidirectional streaming
4. **Binary Format**: Smaller payload size
5. **Modern**: Industry standard for microservices

## 📚 Additional Resources

- [gRPC Documentation](https://grpc.io/docs/)
- [Protocol Buffers Guide](https://developers.google.com/protocol-buffers)
- [Spring Boot gRPC](https://yidongnan.github.io/grpc-spring-boot-starter/)
