package com.demo.opa.service;

import com.demo.opa.model.Document;
import com.demo.opa.model.EditRequest;
import com.demo.opa.model.EditRequest.EditRequestStatus;
import com.demo.opa.model.EditRequestDto;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Service for managing edit requests in the escalation workflow.
 * In a real application, this would connect to a database.
 */
@Slf4j
@Service
public class EditRequestService {

    private final Map<String, EditRequest> editRequests = new ConcurrentHashMap<>();
    private final DocumentService documentService;
    private int idCounter = 1;

    public EditRequestService(DocumentService documentService) {
        this.documentService = documentService;
    }

    @PostConstruct
    public void init() {
        // Initialize with a sample pending edit request for demo
        Document doc = documentService.findById("1").orElse(null);
        if (doc != null) {
            EditRequest sampleRequest = EditRequest.builder()
                    .id(String.valueOf(idCounter++))
                    .documentId("1")
                    .originalDocumentTitle(doc.getTitle())
                    .requestedBy("editor")
                    .proposedTitle("Updated Public Announcement")
                    .proposedContent("This is an updated public document with new information.")
                    .proposedClassification("public")
                    .status(EditRequestStatus.PENDING)
                    .createdAt(LocalDateTime.now().minusHours(2))
                    .build();
            editRequests.put(sampleRequest.getId(), sampleRequest);
            log.info("Created sample edit request for demo");
        }
    }

    /**
     * Create a new edit request.
     */
    public EditRequest createEditRequest(String documentId, String requestedBy, EditRequestDto dto) {
        Optional<Document> docOpt = documentService.findById(documentId);
        if (docOpt.isEmpty()) {
            throw new IllegalArgumentException("Document not found: " + documentId);
        }

        Document doc = docOpt.get();
        
        // Check if there's already a pending request for this document by this user
        boolean hasPending = editRequests.values().stream()
                .anyMatch(req -> req.getDocumentId().equals(documentId) 
                        && req.getRequestedBy().equals(requestedBy)
                        && req.getStatus() == EditRequestStatus.PENDING);
        
        if (hasPending) {
            throw new IllegalStateException("You already have a pending edit request for this document");
        }

        String id = String.valueOf(idCounter++);
        EditRequest request = EditRequest.builder()
                .id(id)
                .documentId(documentId)
                .originalDocumentTitle(doc.getTitle())
                .requestedBy(requestedBy)
                .proposedTitle(dto.getProposedTitle())
                .proposedContent(dto.getProposedContent())
                .proposedClassification(dto.getProposedClassification())
                .status(EditRequestStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .build();

        editRequests.put(id, request);
        log.info("User {} created edit request {} for document {}", requestedBy, id, documentId);
        return request;
    }

    /**
     * Find all edit requests.
     */
    public List<EditRequest> findAll() {
        return new ArrayList<>(editRequests.values());
    }

    /**
     * Find all pending edit requests (for admin).
     */
    public List<EditRequest> findAllPending() {
        return editRequests.values().stream()
                .filter(req -> req.getStatus() == EditRequestStatus.PENDING)
                .sorted(Comparator.comparing(EditRequest::getCreatedAt).reversed())
                .collect(Collectors.toList());
    }

    /**
     * Find edit requests by the user who requested them.
     */
    public List<EditRequest> findByRequestedBy(String username) {
        return editRequests.values().stream()
                .filter(req -> req.getRequestedBy().equals(username))
                .sorted(Comparator.comparing(EditRequest::getCreatedAt).reversed())
                .collect(Collectors.toList());
    }

    /**
     * Find a specific edit request by ID.
     */
    public Optional<EditRequest> findById(String id) {
        return Optional.ofNullable(editRequests.get(id));
    }

    /**
     * Find pending edit request for a specific document.
     */
    public Optional<EditRequest> findPendingByDocumentId(String documentId) {
        return editRequests.values().stream()
                .filter(req -> req.getDocumentId().equals(documentId) 
                        && req.getStatus() == EditRequestStatus.PENDING)
                .findFirst();
    }

    /**
     * Approve an edit request and apply changes to the document.
     */
    public EditRequest approveRequest(String requestId, String adminUsername) {
        EditRequest request = editRequests.get(requestId);
        if (request == null) {
            throw new IllegalArgumentException("Edit request not found: " + requestId);
        }

        if (request.getStatus() != EditRequestStatus.PENDING) {
            throw new IllegalStateException("Edit request is not pending");
        }

        // Apply the proposed changes to the document
        Document proposedChanges = Document.builder()
                .title(request.getProposedTitle())
                .content(request.getProposedContent())
                .classification(request.getProposedClassification())
                .build();

        documentService.updateDocument(request.getDocumentId(), proposedChanges);

        // Update the request status
        request.setStatus(EditRequestStatus.APPROVED);
        request.setReviewedBy(adminUsername);
        request.setReviewedAt(LocalDateTime.now());

        log.info("Admin {} approved edit request {} for document {}", 
                adminUsername, requestId, request.getDocumentId());
        return request;
    }

    /**
     * Reject an edit request with a comment.
     */
    public EditRequest rejectRequest(String requestId, String adminUsername, String comment) {
        EditRequest request = editRequests.get(requestId);
        if (request == null) {
            throw new IllegalArgumentException("Edit request not found: " + requestId);
        }

        if (request.getStatus() != EditRequestStatus.PENDING) {
            throw new IllegalStateException("Edit request is not pending");
        }

        request.setStatus(EditRequestStatus.REJECTED);
        request.setReviewedBy(adminUsername);
        request.setReviewComment(comment);
        request.setReviewedAt(LocalDateTime.now());

        log.info("Admin {} rejected edit request {} for document {} with comment: {}", 
                adminUsername, requestId, request.getDocumentId(), comment);
        return request;
    }

    /**
     * Cancel a pending edit request (by the requester).
     */
    public boolean cancelRequest(String requestId, String username) {
        EditRequest request = editRequests.get(requestId);
        if (request == null) {
            return false;
        }

        if (!request.getRequestedBy().equals(username)) {
            throw new IllegalStateException("You can only cancel your own edit requests");
        }

        if (request.getStatus() != EditRequestStatus.PENDING) {
            throw new IllegalStateException("Can only cancel pending edit requests");
        }

        editRequests.remove(requestId);
        log.info("User {} canceled edit request {}", username, requestId);
        return true;
    }
}
