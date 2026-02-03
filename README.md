# OPA Demo Application

A comprehensive demo application demonstrating **Open Policy Agent (OPA)** integration with **Spring Boot** backend and **Angular** frontend.

## 🎯 Overview

This demo showcases how to implement externalized authorization using OPA. It features a Document Management System where access to documents is controlled by OPA policies based on:

- **RBAC** (Role-Based Access Control) - Admin, Editor, Viewer roles
- **ABAC** (Attribute-Based Access Control) - Document ownership and classification levels

## 🚀 Quick Start

### Prerequisites

- Docker and Docker Compose installed
- (Optional) Java 17+ for local backend development
- (Optional) Node.js 18+ for local frontend development

### Run with Docker Compose

```bash
# Start all services
docker-compose up --build

# Access the application
# Frontend: http://localhost:4200
# Backend API: http://localhost:8080/api
# OPA Server: http://localhost:8181
```

### Demo Credentials

| Username | Password | Role   | Permissions                          |
|----------|----------|--------|--------------------------------------|
| admin    | admin    | Admin  | Full access to all documents         |
| editor   | editor   | Editor | Read all, edit own documents         |
| viewer   | viewer   | Viewer | Read public documents only           |

## 📁 Project Structure

```
OPA/
├── docker-compose.yml          # Docker orchestration
├── opa/
│   ├── policies/
│   │   ├── authz.rego         # Main authorization policy
│   │   └── authz_test.rego    # Policy unit tests
│   └── data/
│       └── users.json         # User data for OPA
├── backend/                    # Spring Boot backend
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/java/com/demo/opa/
│       ├── controller/        # REST endpoints
│       ├── service/           # Business logic & OPA client
│       ├── model/            # Data models
│       └── config/           # Security & OPA config
└── frontend/                  # Angular frontend
    ├── package.json
    ├── Dockerfile
    └── src/app/
        ├── components/       # UI components
        ├── services/         # API services
        └── guards/           # Route guards
```

## 🔐 OPA Policies

The Rego policies implement:

1. **Role Permissions**
   - Admin: read, create, update, delete
   - Editor: read, create, update (own documents only)
   - Viewer: read only

2. **Classification Levels**
   - Public (Level 1): Accessible by all
   - Internal (Level 2): Editors and Admins
   - Confidential (Level 3): Admins only

### Test OPA Policies

```bash
cd opa
opa test policies/ -v
```

## 🛠️ Local Development

### Backend (Spring Boot)

```bash
cd backend
mvn spring-boot:run
```

### Frontend (Angular)

```bash
cd frontend
npm install
npm start
```

### OPA Server (standalone)

```bash
docker run -p 8181:8181 -v ./opa/policies:/policies -v ./opa/data:/data \
  openpolicyagent/opa:latest run --server /policies /data
```

## 📚 API Endpoints

| Method | Endpoint                    | Description              |
|--------|---------------------------- |--------------------------|
| POST   | /api/auth/login             | Login                    |
| GET    | /api/auth/me                | Get current user         |
| GET    | /api/documents              | List documents           |
| GET    | /api/documents/{id}         | Get document             |
| POST   | /api/documents              | Create document          |
| PUT    | /api/documents/{id}         | Update document          |
| DELETE | /api/documents/{id}         | Delete document          |
| GET    | /api/documents/{id}/permissions | Get OPA decision     |
| GET    | /api/opa/roles              | Get role information     |

## 🧪 Testing OPA Decisions

You can test OPA directly:

```bash
curl -X POST http://localhost:8181/v1/data/authz/allow_with_classification \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "user": {"username": "editor", "role": "editor"},
      "action": "update",
      "resource": {"id": "1", "owner": "editor", "classification": "internal"}
    }
  }'
```

## 📖 Learning Resources

- [Open Policy Agent Documentation](https://www.openpolicyagent.org/docs/)
- [Rego Policy Language](https://www.openpolicyagent.org/docs/latest/policy-language/)
- [Spring Security with OPA](https://www.baeldung.com/spring-security-authorization-opa)
