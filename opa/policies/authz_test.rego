package authz

import future.keywords.if

# ============================================================
# TEST CASES FOR OPA POLICIES
# ============================================================

# Test: Admin can read documents
test_admin_can_read if {
    allow with input as {
        "user": {"username": "admin", "role": "admin"},
        "action": "read",
        "resource": {"id": "1", "owner": "someone", "classification": "public"}
    }
}

# Test: Admin can delete documents
test_admin_can_delete if {
    allow with input as {
        "user": {"username": "admin", "role": "admin"},
        "action": "delete",
        "resource": {"id": "1", "owner": "someone", "classification": "public"}
    }
}

# Test: Editor can read documents
test_editor_can_read if {
    allow with input as {
        "user": {"username": "editor1", "role": "editor"},
        "action": "read",
        "resource": {"id": "1", "owner": "someone", "classification": "public"}
    }
}

# Test: Editor can update own documents
test_editor_can_update_own if {
    allow with input as {
        "user": {"username": "editor1", "role": "editor"},
        "action": "update",
        "resource": {"id": "1", "owner": "editor1", "classification": "public"}
    }
}

# Test: Editor cannot update others' documents
test_editor_cannot_update_others if {
    not allow with input as {
        "user": {"username": "editor1", "role": "editor"},
        "action": "update",
        "resource": {"id": "1", "owner": "someone_else", "classification": "public"}
    }
}

# Test: Editor cannot delete documents
test_editor_cannot_delete if {
    not allow with input as {
        "user": {"username": "editor1", "role": "editor"},
        "action": "delete",
        "resource": {"id": "1", "owner": "editor1", "classification": "public"}
    }
}

# Test: Viewer can read documents
test_viewer_can_read if {
    allow with input as {
        "user": {"username": "viewer1", "role": "viewer"},
        "action": "read",
        "resource": {"id": "1", "owner": "someone", "classification": "public"}
    }
}

# Test: Viewer cannot create documents
test_viewer_cannot_create if {
    not allow with input as {
        "user": {"username": "viewer1", "role": "viewer"},
        "action": "create",
        "resource": {}
    }
}

# Test: Viewer cannot access confidential documents
test_viewer_cannot_access_confidential if {
    not allow_with_classification with input as {
        "user": {"username": "viewer1", "role": "viewer"},
        "action": "read",
        "resource": {"id": "1", "owner": "someone", "classification": "confidential"}
    }
}

# Test: Admin can access confidential documents
test_admin_can_access_confidential if {
    allow_with_classification with input as {
        "user": {"username": "admin", "role": "admin"},
        "action": "read",
        "resource": {"id": "1", "owner": "someone", "classification": "confidential"}
    }
}
