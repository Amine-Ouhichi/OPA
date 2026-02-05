package com.demo.opa.controller;

import com.demo.opa.model.EditRequest;
import com.demo.opa.model.EditRequestDto;
import com.demo.opa.model.ReviewRequestDto;
import com.demo.opa.service.EditRequestService;
import com.demo.opa.service.OpaService;
import com.demo.opa.service.UserService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST Controller for edit request escalation workflow.
 */
@Slf4j
@RestController
@RequestMapping("/api/edit-requests")
public class EditRequestController {

    private final EditRequestService editRequestService;
    private final OpaService opaService;
    private final UserService userService;

    public EditRequestController(EditRequestService editRequestService, 
                                  OpaService opaService, 
                                  UserService userService) {
        this.editRequestService = editRequestService;
        this.opaService = opaService;
        this.userService = userService;
    }

    /**
     * Create a new edit request (for editors).
     */
    @PostMapping
    public ResponseEntity<?> createEditRequest(@RequestBody EditRequestDto dto, Authentication auth) {
        String username = auth.getName();
        String role = getUserRole(username);

        log.info("User {} (role: {}) requesting to create edit request for document {}", 
                username, role, dto.getDocumentId());

        // Check OPA policy for creating edit requests
        if (!opaService.canRequestEdit(username, role)) {
            log.warn("User {} denied edit request creation by OPA", username);
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(createErrorResponse("You don't have permission to request edits"));
        }

        try {
            EditRequest request = editRequestService.createEditRequest(
                    dto.getDocumentId(), username, dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(request);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(createErrorResponse(e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(createErrorResponse(e.getMessage()));
        }
    }

    /**
     * Get all pending edit requests (for admins).
     */
    @GetMapping
    public ResponseEntity<?> getAllPendingRequests(Authentication auth) {
        String username = auth.getName();
        String role = getUserRole(username);

        log.info("User {} (role: {}) requesting all pending edit requests", username, role);

        // Check OPA policy for viewing edit requests
        if (!opaService.canViewEditRequests(username, role)) {
            log.warn("User {} denied view edit requests by OPA", username);
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(createErrorResponse("You don't have permission to view all edit requests"));
        }

        List<EditRequest> requests = editRequestService.findAllPending();
        return ResponseEntity.ok(requests);
    }

    /**
     * Get your own edit requests (for editors).
     */
    @GetMapping("/my-requests")
    public ResponseEntity<List<EditRequest>> getMyRequests(Authentication auth) {
        String username = auth.getName();
        log.info("User {} requesting their own edit requests", username);

        List<EditRequest> requests = editRequestService.findByRequestedBy(username);
        return ResponseEntity.ok(requests);
    }

    /**
     * Get a specific edit request by ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getEditRequest(@PathVariable String id, Authentication auth) {
        String username = auth.getName();
        String role = getUserRole(username);

        return editRequestService.findById(id)
                .map(request -> {
                    // Allow if admin OR if the user is the requester
                    if (role.equals("admin") || request.getRequestedBy().equals(username)) {
                        return ResponseEntity.ok(request);
                    }
                    return ResponseEntity.status(HttpStatus.FORBIDDEN)
                            .body(createErrorResponse("You don't have permission to view this edit request"));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Approve an edit request (for admins).
     */
    @PostMapping("/{id}/approve")
    public ResponseEntity<?> approveRequest(@PathVariable String id, Authentication auth) {
        String username = auth.getName();
        String role = getUserRole(username);

        log.info("User {} (role: {}) attempting to approve edit request {}", username, role, id);

        // Check OPA policy for approving edit requests
        if (!opaService.canApproveEdit(username, role)) {
            log.warn("User {} denied edit request approval by OPA", username);
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(createErrorResponse("You don't have permission to approve edit requests"));
        }

        try {
            EditRequest request = editRequestService.approveRequest(id, username);
            return ResponseEntity.ok(request);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(createErrorResponse(e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(createErrorResponse(e.getMessage()));
        }
    }

    /**
     * Reject an edit request (for admins).
     */
    @PostMapping("/{id}/reject")
    public ResponseEntity<?> rejectRequest(@PathVariable String id, 
                                            @RequestBody(required = false) ReviewRequestDto dto,
                                            Authentication auth) {
        String username = auth.getName();
        String role = getUserRole(username);

        log.info("User {} (role: {}) attempting to reject edit request {}", username, role, id);

        // Check OPA policy for rejecting edit requests
        if (!opaService.canApproveEdit(username, role)) {
            log.warn("User {} denied edit request rejection by OPA", username);
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(createErrorResponse("You don't have permission to reject edit requests"));
        }

        try {
            String comment = dto != null ? dto.getComment() : null;
            EditRequest request = editRequestService.rejectRequest(id, username, comment);
            return ResponseEntity.ok(request);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(createErrorResponse(e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(createErrorResponse(e.getMessage()));
        }
    }

    /**
     * Cancel your own pending edit request.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> cancelRequest(@PathVariable String id, Authentication auth) {
        String username = auth.getName();

        log.info("User {} attempting to cancel edit request {}", username, id);

        try {
            boolean deleted = editRequestService.cancelRequest(id, username);
            if (deleted) {
                return ResponseEntity.ok(Map.of("message", "Edit request canceled successfully"));
            }
            return ResponseEntity.notFound().build();
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(createErrorResponse(e.getMessage()));
        }
    }

    private String getUserRole(String username) {
        return userService.findByUsername(username)
                .map(user -> user.getRole())
                .orElse("viewer");
    }

    private Map<String, String> createErrorResponse(String message) {
        return Map.of("error", message);
    }
}
