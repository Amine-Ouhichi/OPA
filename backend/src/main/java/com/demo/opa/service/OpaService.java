package com.demo.opa.service;

import com.demo.opa.model.Document;
import com.demo.opa.model.OpaRequest;
import com.demo.opa.model.OpaResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

/**
 * Service for communicating with Open Policy Agent (OPA) server
 * for authorization decisions.
 */
@Slf4j
@Service
public class OpaService {

    private final WebClient opaWebClient;
    
    @Value("${opa.policy-path}")
    private String policyPath;

    public OpaService(WebClient opaWebClient) {
        this.opaWebClient = opaWebClient;
    }

    /**
     * Check if a user is allowed to perform an action on a document
     */
    public boolean isAllowed(String username, String role, String action, Document document) {
        OpaRequest request = buildRequest(username, role, action, document);
        
        log.debug("Sending OPA request: {}", request);
        
        int maxRetries = 3;
        int retryDelay = 1000; // Start with 1 second
        
        for (int attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                OpaResponse response = opaWebClient.post()
                        .uri(policyPath)
                        .body(Mono.just(request), OpaRequest.class)
                        .retrieve()
                        .bodyToMono(OpaResponse.class)
                        .block();

                boolean allowed = response != null && Boolean.TRUE.equals(response.getResult());
                
                log.info("OPA Decision: user={}, action={}, resource={}, allowed={}",
                        username, action, document != null ? document.getId() : "null", allowed);
                
                return allowed;
            } catch (Exception e) {
                log.warn("OPA request attempt {}/{} failed: {}", attempt, maxRetries, e.getMessage());
                if (attempt < maxRetries) {
                    try {
                        Thread.sleep(retryDelay);
                        retryDelay *= 2; // Exponential backoff
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                } else {
                    log.error("Error querying OPA after {} attempts: {}", maxRetries, e.getMessage());
                }
            }
        }
        // Fail closed - deny access if OPA is unavailable
        return false;
    }

    /**
     * Check if a user is allowed to perform an action (without specific document)
     */
    public boolean isAllowed(String username, String role, String action) {
        return isAllowed(username, role, action, null);
    }

    /**
     * Build OPA request from user and resource information
     */
    private OpaRequest buildRequest(String username, String role, String action, Document document) {
        OpaRequest.ResourceInfo resourceInfo = null;
        
        if (document != null) {
            resourceInfo = OpaRequest.ResourceInfo.builder()
                    .id(document.getId())
                    .owner(document.getOwner())
                    .classification(document.getClassification())
                    .build();
        } else {
            // Default resource for actions like 'create' that don't have a document yet
            resourceInfo = OpaRequest.ResourceInfo.builder()
                    .id("")
                    .owner("")
                    .classification("public")
                    .build();
        }

        return OpaRequest.builder()
                .input(OpaRequest.OpaInput.builder()
                        .user(OpaRequest.UserInfo.builder()
                                .username(username)
                                .role(role)
                                .build())
                        .action(action)
                        .resource(resourceInfo)
                        .build())
                .build();
    }

    /**
     * Get detailed decision information from OPA (for debugging/demo purposes)
     */
    public Object getDecisionDetails(String username, String role, String action, Document document) {
        OpaRequest request = buildRequest(username, role, action, document);
        
        try {
            return opaWebClient.post()
                    .uri("/v1/data/authz/decision")
                    .body(Mono.just(request), OpaRequest.class)
                    .retrieve()
                    .bodyToMono(Object.class)
                    .block();
        } catch (Exception e) {
            log.error("Error getting OPA decision details: {}", e.getMessage());
            return null;
        }
    }

    // ============================================================
    // ESCALATION WORKFLOW METHODS
    // ============================================================

    /**
     * Check if a user can request edits on documents they don't own.
     * Only editors can request edits.
     */
    public boolean canRequestEdit(String username, String role) {
        OpaRequest request = buildRequest(username, role, "request_edit", null);
        
        try {
            OpaResponse response = opaWebClient.post()
                    .uri("/v1/data/authz/can_request_edit")
                    .body(Mono.just(request), OpaRequest.class)
                    .retrieve()
                    .bodyToMono(OpaResponse.class)
                    .block();

            boolean allowed = response != null && Boolean.TRUE.equals(response.getResult());
            log.info("OPA Decision (can_request_edit): user={}, role={}, allowed={}", 
                    username, role, allowed);
            return allowed;
        } catch (Exception e) {
            log.error("Error checking can_request_edit: {}", e.getMessage());
            return false;
        }
    }

    /**
     * Check if a user can approve/reject edit requests.
     * Only admins can approve edit requests.
     */
    public boolean canApproveEdit(String username, String role) {
        OpaRequest request = buildRequest(username, role, "approve_edit", null);
        
        try {
            OpaResponse response = opaWebClient.post()
                    .uri("/v1/data/authz/can_approve_edit")
                    .body(Mono.just(request), OpaRequest.class)
                    .retrieve()
                    .bodyToMono(OpaResponse.class)
                    .block();

            boolean allowed = response != null && Boolean.TRUE.equals(response.getResult());
            log.info("OPA Decision (can_approve_edit): user={}, role={}, allowed={}", 
                    username, role, allowed);
            return allowed;
        } catch (Exception e) {
            log.error("Error checking can_approve_edit: {}", e.getMessage());
            return false;
        }
    }

    /**
     * Check if a user can view all pending edit requests.
     * Only admins can view all pending edit requests.
     */
    public boolean canViewEditRequests(String username, String role) {
        OpaRequest request = buildRequest(username, role, "view_edit_requests", null);
        
        try {
            OpaResponse response = opaWebClient.post()
                    .uri("/v1/data/authz/can_view_edit_requests")
                    .body(Mono.just(request), OpaRequest.class)
                    .retrieve()
                    .bodyToMono(OpaResponse.class)
                    .block();

            boolean allowed = response != null && Boolean.TRUE.equals(response.getResult());
            log.info("OPA Decision (can_view_edit_requests): user={}, role={}, allowed={}", 
                    username, role, allowed);
            return allowed;
        } catch (Exception e) {
            log.error("Error checking can_view_edit_requests: {}", e.getMessage());
            return false;
        }
    }
}
