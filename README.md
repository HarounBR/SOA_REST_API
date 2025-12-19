# 🎓 SOA University Management System

A robust, multi-protocol microservices ecosystem demonstrating modern **Service-Oriented Architecture (SOA)**. This project integrates multiple languages, protocols, and databases into a unified university management platform.

---

## 🏛️ System Architecture

The system is built on a distributed microservices model with an API Gateway acting as the single entry point.

```mermaid
graph TD
    Client[Frontend: HTML/JS/CSS] -- REST/SOAP --> Gateway[API Gateway: Spring Cloud]
    
    subgraph "Internal Network"
        Gateway --> Auth[Auth Service: Node.js/Express]
        Gateway --> Students[Student Service: Node.js/Express]
        Gateway --> Courses[Course Service: SOAP/Spring Boot]
        Gateway --> GradeREST[Grade Service REST: Spring Boot]
        GradeREST -- gRPC internal --> GradeGRPC[Grade Service gRPC: Spring Boot]
    end

    Auth --> Mongo[(MongoDB)]
    Students --> Mongo
    Courses --> MySQL[(MySQL)]
    GradeGRPC --> MySQL
```

---

## 🚀 Key Features

- **Multi-Protocol Communication**: Demonstrates **REST/JSON**, **SOAP/XML**, and **gRPC/Protobuf** benchmarks.
- **Polyglot Microservices**: Combines the strengths of **Node.js** (Auth, Students) and **Java Spring Boot** (Courses, Grades, Gateway).
- **Advanced Security**: 
    - Full **JWT (JSON Web Token)** authentication flow with access and refresh tokens.
    - **Role-Based Access Control (RBAC)**: Admin, Teacher, and Student roles.
    - **Port Hardening**: Databases and microservices are isolated inside the Docker network.
- **Unified Gateway**: Centralized routing, CORS management, and protocol translation via Spring Cloud Gateway.
- **Modern UI**: A responsive, premium dashboard with glassmorphism aesthetics and real-time state management.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Vanilla JS, HTML5, CSS3 (Glassmorphism), Tailwind |
| **Gateway** | Java 17, Spring Cloud Gateway |
| **Auth/Students** | Node.js, Express, Mongoose, JWT |
| **Courses** | Spring Boot, Spring Web Services (SOAP), MySQL |
| **Grades** | Spring Boot, gRPC, Protobuf, MySQL |
| **DevOps** | Docker, Docker Compose |

---

## 📂 Project Structure

```text
├── services/
│   ├── api-gateway/     # Centralized routing & security
│   ├── auth-service/    # User identity & JWT management
│   ├── student-service/ # Student profile management
│   ├── course-service/  # Course catalog (SOAP-based)
│   └── grade-service/   # Grading engine (gRPC + REST)
├── UI/                  # Frontend Web Application
└── Docker/              # Orchestration & DB Initialization
```

---

## ⚙️ Quick Start (Docker)

### 1. Prerequisites
- [Docker](https://docs.docker.com/get-docker/) & [Docker Compose](https://docs.docker.com/compose/install/)
- Node.js (for running demo scripts)

### 2. Setup Secrets
The project uses `.env` files for security. Before starting, copy the examples:
```bash
cp services/auth-service/.env.example services/auth-service/.env
cp services/course-service/.env.example services/course-service/.env
cp services/student-service/.env.example services/student-service/.env
cp services/grade-service/.env.example services/grade-service/.env
```

### 3. Launch the Architecture
```bash
cd Docker
docker-compose up --build
```
The system will be available at:
- **Frontend**: `http://localhost:3000`
- **Gateway**: `http://localhost:8080`

---

## 🧪 Testing & Demos
Run the automated scenario to see the services communicating via REST, SOAP, and gRPC:
```bash
# From the root directory
node services/student-service/demo_full_scenario.js
```

---

## 🔒 Security Note
This project follows professional security standards:
1. **Secrets are ignored** by Git via `.gitignore`.
2. **Databases are not exposed** to the host machine.
3. **Internal gRPC traffic** is shielded from direct public access.

---

## 👨‍💻 Contributor
- **HarounBR** - *Third-year LGLSI student*

---
*Developed as part of the SOA Architecture Course.*
