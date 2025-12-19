# Grade Service Implementation with gRPC

## Overview
This document outlines the implementation of the **grade-service** using gRPC protocol, completing the SOA architecture with three different communication protocols: REST, SOAP, and gRPC.

---

## Architecture Summary

```
Protocol Distribution:
├── REST (JSON)    → Auth Service, Student Service
├── SOAP (XML)     → Course Service
└── gRPC (Protobuf) → Grade Service ✨ NEW
```

---

## 1. Technology Stack

### Grade Service
- **Language:** Java 17
- **Framework:** Spring Boot 3.2.0
- **Database:** MongoDB (consistency with auth/student services)
- **Protocol:** gRPC (Protocol Buffers)
- **Port:** 7000 (gRPC), 7001 (REST wrapper for UI)

### Dependencies (pom.xml)
```xml
<!-- gRPC -->
<dependency>
    <groupId>net.devh</groupId>
    <artifactId>grpc-server-spring-boot-starter</artifactId>
    <version>2.15.0.RELEASE</version>
</dependency>

<!-- MongoDB -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-mongodb</artifactId>
</dependency>

<!-- JWT Security -->
<dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt-api</artifactId>
    <version>0.11.5</version>
</dependency>
```

---

## 2. Proto Definition

**File:** `src/main/proto/grade.proto`

```protobuf
syntax = "proto3";

option java_multiple_files = true;
option java_package = "com.university.grade.proto";
option java_outer_classname = "GradeProto";

package university.grade;

// Main gRPC Service
service GradeService {
  // Get a single grade by ID
  rpc GetGrade(GetGradeRequest) returns (GradeResponse);
  
  // Get all grades for a student
  rpc GetStudentGrades(StudentGradesRequest) returns (StudentGradesResponse);
  
  // Get all grades for a course
  rpc GetCourseGrades(CourseGradesRequest) returns (CourseGradesResponse);
  
  // Add a new grade
  rpc AddGrade(AddGradeRequest) returns (GradeResponse);
  
  // Update an existing grade
  rpc UpdateGrade(UpdateGradeRequest) returns (GradeResponse);
  
  // Delete a grade
  rpc DeleteGrade(DeleteGradeRequest) returns (DeleteResponse);
  
  // Calculate student average
  rpc CalculateStudentAverage(AverageRequest) returns (AverageResponse);
  
  // Stream all grades (advanced feature)
  rpc StreamGrades(StreamGradesRequest) returns (stream GradeResponse);
}

// Message Definitions
message Grade {
  string id = 1;
  string studentId = 2;
  string courseId = 3;
  double value = 4;
  string date = 5;
  string createdBy = 6;
  string semester = 7;
  string academicYear = 8;
}

message GetGradeRequest {
  string id = 1;
}

message GradeResponse {
  Grade grade = 1;
  string message = 2;
}

message StudentGradesRequest {
  string studentId = 1;
  string semester = 2;       // optional filter
  string academicYear = 3;   // optional filter
}

message StudentGradesResponse {
  repeated Grade grades = 1;
  double average = 2;
  int32 totalGrades = 3;
}

message CourseGradesRequest {
  string courseId = 1;
  string academicYear = 2;
}

message CourseGradesResponse {
  repeated Grade grades = 1;
  double average = 2;
  int32 totalStudents = 3;
}

message AddGradeRequest {
  string studentId = 1;
  string courseId = 2;
  double value = 3;
  string semester = 4;
  string academicYear = 5;
}

message UpdateGradeRequest {
  string id = 1;
  double value = 2;
}

message DeleteGradeRequest {
  string id = 1;
}

message DeleteResponse {
  bool success = 1;
  string message = 2;
}

message AverageRequest {
  string studentId = 1;
  string semester = 2;
  string academicYear = 3;
}

message AverageResponse {
  double average = 1;
  int32 gradeCount = 2;
  string studentId = 3;
}

message StreamGradesRequest {
  string filter = 1;  // optional filter criteria
}
```

---

## 3. Data Model (MongoDB)

```java
@Document(collection = "grades")
public class Grade {
    @Id
    private String id;
    
    private String studentId;
    private String courseId;
    private Double value;
    
    private String date;
    private String createdBy;
    private String semester;
    private String academicYear;
    
    // Getters, Setters, Constructors
}
```

---

## 4. Service Implementation Structure

```
grade-service/
├── src/
│   ├── main/
│   │   ├── java/com/university/grade/
│   │   │   ├── GradeServiceApplication.java
│   │   │   ├── config/
│   │   │   │   ├── MongoConfig.java
│   │   │   │   └── GrpcConfig.java
│   │   │   ├── grpc/
│   │   │   │   ├── GradeServiceGrpcImpl.java
│   │   │   │   └── interceptor/
│   │   │   │       └── JwtAuthInterceptor.java
│   │   │   ├── rest/
│   │   │   │   └── GradeRestController.java  // REST wrapper for UI
│   │   │   ├── model/
│   │   │   │   └── Grade.java
│   │   │   ├── repository/
│   │   │   │   └── GradeRepository.java
│   │   │   └── service/
│   │   │       └── GradeBusinessService.java
│   │   ├── proto/
│   │   │   └── grade.proto
│   │   └── resources/
│   │       └── application.yml
│   └── test/
├── pom.xml
└── Dockerfile
```

---

## 5. Gateway Configuration

### API Gateway Routes (Already Updated)

```yaml
# gRPC route (native gRPC clients)
- id: grade-service-grpc
  uri: grpc://grade-service:7000
  predicates:
    - Path=/university.grade.GradeService/**
  metadata:
    protocol: grpc

# REST route (for web frontend)
- id: grade-service-rest
  uri: http://grade-service:7001
  predicates:
    - Path=/v1/grades/**
```

**Key Points:**
- **Port 7000:** Pure gRPC endpoint
- **Port 7001:** REST wrapper for browser compatibility
- Gateway handles **both** gRPC and REST simultaneously

---

## 6. JWT Authentication Strategy

### gRPC Interceptor
```java
@Component
public class JwtAuthInterceptor implements ServerInterceptor {
    
    @Autowired
    private JwtUtil jwtUtil;
    
    @Override
    public <ReqT, RespT> ServerCall.Listener<ReqT> interceptCall(
            ServerCall<ReqT, RespT> call,
            Metadata headers,
            ServerCallHandler<ReqT, RespT> next) {
        
        String token = extractToken(headers);
        
        if (token == null || !jwtUtil.validateToken(token)) {
            call.close(Status.UNAUTHENTICATED
                .withDescription("Invalid or missing JWT token"), headers);
            return new ServerCall.Listener<>() {};
        }
        
        // Extract roles for authorization
        List<String> roles = jwtUtil.getRoles(token);
        Context context = Context.current()
            .withValue(Context.key("roles"), roles);
        
        return Contexts.interceptCall(context, call, headers, next);
    }
    
    private String extractToken(Metadata headers) {
        String auth = headers.get(Metadata.Key.of("authorization", 
                                  Metadata.ASCII_STRING_MARSHALLER));
        if (auth != null && auth.startsWith("Bearer ")) {
            return auth.substring(7);
        }
        return null;
    }
}
```

---

## 7. Frontend Integration

### Option A: REST Wrapper (Recommended for Browser)
```javascript
// js/grades.js
const GradeService = {
    async getStudentGrades(studentId) {
        return await makeRequest(
            `${API_BASE_URL}/v1/grades/student/${studentId}`
        );
    },
    
    async addGrade(gradeData) {
        return await makeRequest(`${API_BASE_URL}/v1/grades`, {
            method: 'POST',
            body: JSON.stringify(gradeData)
        });
    },
    
    async calculateAverage(studentId, semester) {
        return await makeRequest(
            `${API_BASE_URL}/v1/grades/average/${studentId}?semester=${semester}`
        );
    }
};
```

### Option B: gRPC-Web (Advanced)
```javascript
import {GradeServiceClient} from './proto/grade_grpc_web_pb';
import {GetStudentGradesRequest} from './proto/grade_pb';

const client = new GradeServiceClient('http://localhost:8080');

const request = new GetStudentGradesRequest();
request.setStudentId(studentId);

const metadata = {'authorization': `Bearer ${token}`};

client.getStudentGrades(request, metadata, (err, response) => {
    if (err) console.error(err);
    else console.log(response.getGradesList());
});
```

---

## 8. Docker Configuration

### Dockerfile
```dockerfile
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn clean package -DskipTests

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 7000 7001
ENTRYPOINT ["java", "-jar", "app.jar"]
```

### docker-compose.yml (Update)
```yaml
grade-service:
  build: ../services/grade-service
  container_name: grade-service
  environment:
    - SPRING_DATA_MONGODB_URI=mongodb://root:root123@mongodb:27017/grade-db?authSource=admin
    - GRPC_SERVER_PORT=7000
    - REST_SERVER_PORT=7001
    - JWT_SECRET=${JWT_SECRET}
  ports:
    - "7000:7000"  # gRPC
    - "7001:7001"  # REST
  depends_on:
    - mongodb
```

---

## 9. Benefits of This Implementation

### ✅ Technical Benefits
1. **Performance:** Protocol Buffers are ~5x faster than JSON
2. **Type Safety:** Compile-time checking with .proto files
3. **Streaming:** Real-time grade updates possible
4. **Language Agnostic:** Proto files work across all languages
5. **Smaller Payload:** Binary format reduces bandwidth

### ✅ Educational Benefits
1. **Complete Protocol Coverage:** REST + SOAP + gRPC
2. **Real-World Pattern:** Mirrors Netflix/Google architectures
3. **Interoperability Demo:** Shows true SOA principles
4. **Modern Stack:** gRPC is used by leading tech companies

### ✅ Project Enhancement
1. **Differentiation:** Stands out in academic projects
2. **Scalability:** gRPC handles high throughput better
3. **Future-Proof:** Industry standard for microservices

---

## 10. Testing Strategy

### gRPC Client Test
```java
@Test
void testAddGrade() {
    ManagedChannel channel = ManagedChannelBuilder
        .forAddress("localhost", 7000)
        .usePlaintext()
        .build();
        
    GradeServiceGrpc.GradeServiceBlockingStub stub = 
        GradeServiceGrpc.newBlockingStub(channel)
            .withCallCredentials(new BearerToken(jwtToken));
    
    AddGradeRequest request = AddGradeRequest.newBuilder()
        .setStudentId("student123")
        .setCourseId("course456")
        .setValue(18.5)
        .build();
    
    GradeResponse response = stub.addGrade(request);
    
    assertNotNull(response.getGrade().getId());
    assertEquals(18.5, response.getGrade().getValue());
}
```

### Using grpcurl (CLI testing)
```bash
# Install grpcurl
brew install grpcurl  # macOS
# or
go install github.com/fullstorydev/grpcurl/cmd/grpcurl@latest

# List services
grpcurl -plaintext localhost:7000 list

# Call method
grpcurl -plaintext -d '{"studentId": "123"}' \
  -H "authorization: Bearer YOUR_JWT_TOKEN" \
  localhost:7000 university.grade.GradeService/GetStudentGrades
```

---

## 11. Next Steps

1. ✅ **Gateway configured** for gRPC routing
2. 🔄 **Create grade-service** project structure
3. 🔄 **Implement proto file** and generate Java classes
4. 🔄 **Build gRPC service** implementation
5. 🔄 **Add REST wrapper** for frontend
6. 🔄 **Update docker-compose** with grade-service
7. 🔄 **Create frontend UI** for grades management
8. 🔄 **Test integration** end-to-end

---

## Conclusion

Implementing the grade-service with **gRPC** will showcase your understanding of:
- Modern microservices patterns
- Protocol diversity (REST, SOAP, gRPC)
- Advanced Spring Cloud Gateway features
- Production-grade architectural decisions

This completes the SOA architecture with three distinct communication protocols, making the project a comprehensive demonstration of service-oriented architecture principles.
