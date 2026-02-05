package com.demo.opa.controller;

import com.demo.opa.model.Document;
import com.demo.opa.service.DocumentService;
import com.demo.opa.service.OpaService;
import com.demo.opa.service.UserService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private final DocumentService documentService;
    private final OpaService opaService;
    private final UserService userService;

    public DocumentController(DocumentService documentService, OpaService opaService, UserService userService) {
        this.documentService = documentService;
        this.opaService = opaService;
        this.userService = userService;
    }

    /**
     * Get all documents the user is allowed to read
     */
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllDocuments(Authentication auth) {
        String username = auth.getName();
        String role = getUserRole(username);

        log.info("User {} (role: {}) requesting all documents", username, role);

        // Get all documents and filter by OPA policy
        List<Map<String, Object>> accessibleDocuments = documentService.findAll().stream()
                .filter(doc -> opaService.isAllowed(username, role, "read", doc))
                .map(doc -> enrichDocumentWithPermissions(doc, username, role))
                .collect(Collectors.toList());

        return ResponseEntity.ok(accessibleDocuments);
    }

    /**
     * Get a specific document by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getDocument(@PathVariable String id, Authentication auth) {
        String username = auth.getName();
        String role = getUserRole(username);

        return documentService.findById(id)
                .map(doc -> {
                    if (opaService.isAllowed(username, role, "read", doc)) {
                        return ResponseEntity.ok(enrichDocumentWithPermissions(doc, username, role));
                    } else {
                        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                                .body(createErrorResponse("Access denied by OPA policy"));
                    }
                })
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Create a new document
     */
    @PostMapping
    public ResponseEntity<?> createDocument(@RequestBody Document document, Authentication auth) {
        String username = auth.getName();
        String role = getUserRole(username);

        if (!opaService.isAllowed(username, role, "create")) {
            log.warn("User {} denied create permission by OPA", username);
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(createErrorResponse("You don't have permission to create documents"));
        }

        // Set the owner to the current user
        document.setOwner(username);
        Document created = documentService.createDocument(document);

        log.info("User {} created document {}", username, created.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * Update an existing document
     */
    @PutMapping("/{id}")
    public ResponseEntity<?> updateDocument(@PathVariable String id, @RequestBody Document document, Authentication auth) {
        String username = auth.getName();
        String role = getUserRole(username);

        return documentService.findById(id)
                .map(existingDoc -> {
                    if (!opaService.isAllowed(username, role, "update", existingDoc)) {
                        log.warn("User {} denied update permission for document {} by OPA", username, id);
                        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                                .body(createErrorResponse("You don't have permission to update this document"));
                    }

                    return documentService.updateDocument(id, document)
                            .map(updated -> {
                                log.info("User {} updated document {}", username, id);
                                return ResponseEntity.ok(enrichDocumentWithPermissions(updated, username, role));
                            })
                            .orElse(ResponseEntity.notFound().build());
                })
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Delete a document
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteDocument(@PathVariable String id, Authentication auth) {
        String username = auth.getName();
        String role = getUserRole(username);

        return documentService.findById(id)
                .map(doc -> {
                    if (!opaService.isAllowed(username, role, "delete", doc)) {
                        log.warn("User {} denied delete permission for document {} by OPA", username, id);
                        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                                .body(createErrorResponse("You don't have permission to delete this document"));
                    }

                    documentService.deleteDocument(id);
                    log.info("User {} deleted document {}", username, id);
                    return ResponseEntity.ok(Map.of("message", "Document deleted successfully"));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Get OPA decision details for a document (for demo/debugging)
     */
    @GetMapping("/{id}/permissions")
    public ResponseEntity<?> getDocumentPermissions(@PathVariable String id, Authentication auth) {
        String username = auth.getName();
        String role = getUserRole(username);

        return documentService.findById(id)
                .map(doc -> {
                    Map<String, Object> permissions = new HashMap<>();
                    permissions.put("document", doc);
                    permissions.put("canRead", opaService.isAllowed(username, role, "read", doc));
                    permissions.put("canUpdate", opaService.isAllowed(username, role, "update", doc));
                    permissions.put("canDelete", opaService.isAllowed(username, role, "delete", doc));
                    permissions.put("opaDecision", opaService.getDecisionDetails(username, role, "read", doc));
                    return ResponseEntity.ok(permissions);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Enrich document with permission flags based on OPA decisions
     */
    private Map<String, Object> enrichDocumentWithPermissions(Document doc, String username, String role) {
        Map<String, Object> enriched = new HashMap<>();
        enriched.put("id", doc.getId());
        enriched.put("title", doc.getTitle());
        enriched.put("content", doc.getContent());
        enriched.put("owner", doc.getOwner());
        enriched.put("classification", doc.getClassification());
        enriched.put("createdAt", doc.getCreatedAt());
        enriched.put("updatedAt", doc.getUpdatedAt());
        
        // Add permission flags for frontend
        enriched.put("canRead", true); // Already filtered
        boolean canUpdate = opaService.isAllowed(username, role, "update", doc);
        enriched.put("canUpdate", canUpdate);
        enriched.put("canDelete", opaService.isAllowed(username, role, "delete", doc));
        
        // Escalation: Can request edit if user cannot directly update but can request edits
        // (editor role on a document they don't own)
        boolean canRequestEdit = !canUpdate && opaService.canRequestEdit(username, role);
        enriched.put("canRequestEdit", canRequestEdit);
        
        return enriched;
    }

    private String getUserRole(String username) {
        return userService.findByUsername(username)
                .map(user -> user.getRole())
                .orElse("viewer"); // Default to viewer if not found
    }

    private Map<String, String> createErrorResponse(String message) {
        return Map.of("error", message);
    }
}
