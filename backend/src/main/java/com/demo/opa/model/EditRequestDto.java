package com.demo.opa.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for creating a new edit request.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EditRequestDto {
    private String documentId;
    private String proposedTitle;
    private String proposedContent;
    private String proposedClassification;
}
