package com.demo.opa.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Represents a pending edit request for escalation workflow.
 * Editors can request edits on documents they don't own,
 * and admins can approve or reject these requests.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EditRequest {
    private String id;
    private String documentId;
    private String originalDocumentTitle;  // For display purposes
    private String requestedBy;             // Editor who requested the edit
    private String proposedTitle;
    private String proposedContent;
    private String proposedClassification;
    private EditRequestStatus status;
    private String reviewedBy;              // Admin who reviewed
    private String reviewComment;
    private LocalDateTime createdAt;
    private LocalDateTime reviewedAt;

    public enum EditRequestStatus {
        PENDING,
        APPROVED,
        REJECTED
    }
}
