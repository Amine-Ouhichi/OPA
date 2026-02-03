package com.demo.opa.controller;

import com.demo.opa.model.OpaRequest;
import com.demo.opa.service.OpaService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Controller to demonstrate OPA policy evaluation directly
 * Useful for learning and debugging OPA policies
 */
@Slf4j
@RestController
@RequestMapping("/api/opa")
public class OpaController {

    private final OpaService opaService;

    public OpaController(OpaService opaService) {
        this.opaService = opaService;
    }

    /**
     * Test OPA policy with custom input
     * Allows users to see exactly how OPA evaluates policies
     */
    @PostMapping("/test")
    public ResponseEntity<Map<String, Object>> testPolicy(
            @RequestBody OpaRequest.OpaInput input,
            Authentication auth) {
        
        log.info("Testing OPA policy with input: {}", input);

        boolean allowed = opaService.isAllowed(
                input.getUser().getUsername(),
                input.getUser().getRole(),
                input.getAction(),
                input.getResource() != null ? 
                    com.demo.opa.model.Document.builder()
                        .id(input.getResource().getId())
                        .owner(input.getResource().getOwner())
                        .classification(input.getResource().getClassification())
                        .build() 
                    : null
        );

        return ResponseEntity.ok(Map.of(
                "input", input,
                "allowed", allowed,
                "evaluatedBy", "OPA"
        ));
    }

    /**
     * Get information about available roles and their permissions
     */
    @GetMapping("/roles")
    public ResponseEntity<Map<String, Object>> getRoleInfo() {
        return ResponseEntity.ok(Map.of(
                "roles", Map.of(
                        "admin", Map.of(
                                "permissions", new String[]{"read", "create", "update", "delete"},
                                "clearanceLevel", "confidential",
                                "description", "Full access to all documents"
                        ),
                        "editor", Map.of(
                                "permissions", new String[]{"read", "create", "update"},
                                "clearanceLevel", "internal",
                                "description", "Can read all and edit own documents"
                        ),
                        "viewer", Map.of(
                                "permissions", new String[]{"read"},
                                "clearanceLevel", "public",
                                "description", "Read-only access to public documents"
                        )
                ),
                "classifications", Map.of(
                        "public", "Level 1 - Accessible by all users",
                        "internal", "Level 2 - Accessible by editors and admins",
                        "confidential", "Level 3 - Accessible only by admins"
                )
        ));
    }
}
