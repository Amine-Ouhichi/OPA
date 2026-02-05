package authz

import future.keywords.if
import future.keywords.in

# Default deny all requests
default allow := false

# ============================================================
# ROLE DEFINITIONS
# ============================================================
# Roles and their permissions
role_permissions := {
    "admin": ["read", "create", "update", "delete"],
    "editor": ["read", "create", "update"],
    "viewer": ["read"]
}

# ============================================================
# MAIN AUTHORIZATION RULE
# ============================================================
# Allow if user has permission through their role
allow if {
    # Get user's role
    user_role := input.user.role
    
    # Get the action being performed
    action := input.action
    
    # Check if the role has this permission
    action in role_permissions[user_role]
    
    # Additional checks based on action type
    action_allowed
}

# ============================================================
# ACTION-SPECIFIC RULES
# ============================================================

# Read is always allowed if user has read permission (checked above)
action_allowed if {
    input.action == "read"
}

# Create is always allowed if user has create permission
action_allowed if {
    input.action == "create"
}

# Update requires either:
# 1. User is admin, OR
# 2. User is the document owner
action_allowed if {
    input.action == "update"
    is_admin_or_owner
}

# Delete requires admin role only
action_allowed if {
    input.action == "delete"
    input.user.role == "admin"
}

# ============================================================
# HELPER RULES
# ============================================================

# Check if user is admin or document owner
is_admin_or_owner if {
    input.user.role == "admin"
}

is_admin_or_owner if {
    input.resource.owner == input.user.username
}

# ============================================================
# CLASSIFICATION LEVEL RULES
# ============================================================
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

# Combined rule: allow AND can access classification
allow_with_classification if {
    allow
    can_access_classification
}

# ============================================================
# QUERY ENDPOINTS FOR DEBUGGING
# ============================================================

# Get user's permissions
user_permissions[permission] if {
    user_role := input.user.role
    permission := role_permissions[user_role][_]
}

# Check specific permission
has_permission(perm) if {
    perm in user_permissions
}

# Get authorization decision details
decision := {
    "allowed": allow_with_classification,
    "user": input.user.username,
    "role": input.user.role,
    "action": input.action,
    "permissions": user_permissions,
    "reason": reason
}

# Reason for decision
reason := "Access granted" if {
    allow_with_classification
}

reason := "Insufficient role permissions" if {
    not allow
}

reason := "Classification level too high" if {
    allow
    not can_access_classification
}

# ============================================================
# ESCALATION / APPROVAL WORKFLOW RULES
# ============================================================

# Default deny for escalation actions
default can_request_edit := false
default can_approve_edit := false
default can_reject_edit := false
default can_view_edit_requests := false

# Editors can request edits on documents they don't own
can_request_edit if {
    input.user.role == "editor"
}

# Admins can also request edits (though they can edit directly)
can_request_edit if {
    input.user.role == "admin"
}

# Only admins can approve edit requests
can_approve_edit if {
    input.user.role == "admin"
}

# Only admins can reject edit requests
can_reject_edit if {
    input.user.role == "admin"
}

# Admins can view all pending edit requests
can_view_edit_requests if {
    input.user.role == "admin"
}

# Escalation decision details for debugging
escalation_decision := {
    "can_request_edit": can_request_edit,
    "can_approve_edit": can_approve_edit,
    "can_reject_edit": can_reject_edit,
    "can_view_edit_requests": can_view_edit_requests,
    "user": input.user.username,
    "role": input.user.role
}

