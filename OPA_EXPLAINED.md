# Understanding Open Policy Agent (OPA) in This Project

## What is OPA?

**Open Policy Agent (OPA)** is a general-purpose policy engine that enables unified, context-aware policy enforcement across the entire stack. Instead of embedding authorization logic directly in your application code, OPA allows you to:

- **Externalize authorization decisions** - Keep business logic separate from policy logic
- **Write policies as code** - Using a declarative language called **Rego**
- **Centralize policy management** - Single source of truth for all access control rules
- **Audit and test policies** - Policies can be unit tested and version controlled

---

## Architecture in This Project

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Angular       │────▶│   Spring Boot    │────▶│      OPA        │
│   Frontend      │     │   Backend        │     │    Server       │
│  (Port 4200)    │     │   (Port 8080)    │     │   (Port 8181)   │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                               │                         │
                               │    Authorization        │
                               │    Request/Response     │
                               │◀────────────────────────│
                               │                         │
                               │  {                      │
                               │    "result": true/false │
                               │  }                      │
```

### Flow of Authorization

1. **User Action**: User tries to create/read/update/delete a document
2. **Backend Intercepts**: Spring Boot controller receives the request
3. **OPA Query**: Backend sends authorization request to OPA with context:
   - User info (username, role)
   - Action being performed (create, read, update, delete)
   - Resource info (document ID, owner, classification)
4. **Policy Evaluation**: OPA evaluates the Rego policy against the input
5. **Decision Returned**: OPA returns `true` (allow) or `false` (deny)
6. **Enforcement**: Backend enforces the decision

---

## Key Components

### 1. OPA Server (Docker Container)

**Location**: Runs as a Docker container on port 8181

**What it does**:
- Loads Rego policies from `/policies` directory
- Loads data (user definitions) from `/data` directory
- Exposes REST API for policy evaluation

**Configuration** (`docker-compose.yml`):
```yaml
opa:
  image: openpolicyagent/opa:latest
  command:
    - "run"
    - "--server"
    - "--addr=0.0.0.0:8181"
    - "/policies"
    - "/data"
  volumes:
    - ./opa/policies:/policies
    - ./opa/data:/data
```

---

### 2. Rego Policies

**Location**: `opa/policies/authz.rego`

Rego is OPA's policy language. Here's how our policies work:

#### Role-Based Access Control (RBAC)

```rego
# Define what each role can do
role_permissions := {
    "admin": ["read", "create", "update", "delete"],
    "editor": ["read", "create", "update"],
    "viewer": ["read"]
}
```

#### Main Authorization Rule

```rego
# Allow if user's role has the required permission
allow if {
    user_role := input.user.role
    action := input.action
    action in role_permissions[user_role]
    action_allowed
}
```

#### Attribute-Based Access Control (ABAC)

```rego
# Classification levels: public < internal < confidential
classification_levels := {
    "public": 1,
    "internal": 2,
    "confidential": 3
}

# User clearance by role
user_clearance := {
    "admin": 3,      # Can access confidential
    "editor": 2,     # Can access up to internal
    "viewer": 1      # Can only access public
}

# Check if user can access document based on classification
can_access_classification if {
    doc_level := classification_levels[input.resource.classification]
    user_level := user_clearance[input.user.role]
    user_level >= doc_level
}
```

---

### 3. Spring Boot OPA Client

**Location**: `backend/src/main/java/com/demo/opa/service/OpaService.java`

This service communicates with OPA:

```java
public boolean isAllowed(String username, String role, String action, Document document) {
    // Build request with user, action, and resource info
    OpaRequest request = buildRequest(username, role, action, document);
    
    // Send to OPA endpoint
    OpaResponse response = opaWebClient.post()
            .uri("/v1/data/authz/allow_with_classification")
            .body(Mono.just(request), OpaRequest.class)
            .retrieve()
            .bodyToMono(OpaResponse.class)
            .block();

    // OPA returns {"result": true} or {"result": false}
    return response != null && Boolean.TRUE.equals(response.getResult());
}
```

---

### 4. Request/Response Format

**Request to OPA** (from backend):
```json
{
  "input": {
    "user": {
      "username": "admin",
      "role": "admin"
    },
    "action": "create",
    "resource": {
      "id": "doc-1",
      "owner": "editor",
      "classification": "internal"
    }
  }
}
```

**Response from OPA**:
```json
{
  "result": true
}
```

---

## Authorization Matrix

| Role   | Public Docs | Internal Docs | Confidential Docs | Create | Update Own | Update All | Delete |
|--------|-------------|---------------|-------------------|--------|------------|------------|--------|
| Admin  | ✅ Read     | ✅ Read       | ✅ Read           | ✅     | ✅         | ✅         | ✅     |
| Editor | ✅ Read     | ✅ Read       | ❌                | ✅     | ✅         | ❌         | ❌     |
| Viewer | ✅ Read     | ❌            | ❌                | ❌     | ❌         | ❌         | ❌     |

---

## Why Use OPA?

### Traditional Approach (Embedded Authorization)
```java
// Authorization logic mixed with business logic
if (user.getRole().equals("admin") || 
    (user.getRole().equals("editor") && document.getOwner().equals(user.getName()))) {
    // Allow update
}
```

**Problems**:
- Hard to change policies without code deployment
- Authorization logic scattered across codebase
- Difficult to audit who can do what
- No way to test policies independently

### OPA Approach (Externalized Authorization)
```java
// Clean separation - just ask OPA
if (opaService.isAllowed(username, role, "update", document)) {
    // Allow update
}
```

**Benefits**:
- ✅ **Decoupled**: Policy changes don't require code changes
- ✅ **Testable**: Policies can be unit tested with `opa test`
- ✅ **Auditable**: Clear, readable policy files
- ✅ **Consistent**: Same policy engine across all services
- ✅ **Version Controlled**: Policies are just files in Git

---

## Testing OPA Policies

You can test the policies directly:

```bash
# Test a policy decision
curl -X POST http://localhost:8181/v1/data/authz/allow_with_classification \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "user": {"username": "viewer", "role": "viewer"},
      "action": "create",
      "resource": {"id": "", "owner": "", "classification": "public"}
    }
  }'

# Response: {"result": false}  (viewers can't create)
```

Run policy unit tests:
```bash
cd opa
opa test policies/ -v
```

---

## Files Overview

| File | Purpose |
|------|---------|
| `opa/policies/authz.rego` | Main authorization policy in Rego |
| `opa/policies/authz_test.rego` | Unit tests for the policy |
| `opa/data/users.json` | User data loaded into OPA |
| `backend/.../OpaService.java` | Java client that calls OPA |
| `backend/.../OpaConfig.java` | WebClient configuration for OPA |
| `backend/.../OpaRequest.java` | Request model sent to OPA |
| `backend/.../OpaResponse.java` | Response model from OPA |

---

## Summary

This project demonstrates **Policy-as-Code** using OPA:

1. **Policies are written in Rego** - A declarative language designed for policy
2. **OPA runs as a sidecar** - Separate container that evaluates policies
3. **Backend delegates authorization** - Instead of hardcoding `if/else` checks
4. **Frontend respects decisions** - Hides UI elements based on permissions

This pattern is used by companies like Netflix, Pinterest, and Goldman Sachs to manage authorization at scale across microservices architectures.
