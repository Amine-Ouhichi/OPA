package com.demo.opa.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Document {
    private String id;
    private String title;
    private String content;
    private String owner;
    private String classification; // public, internal, confidential
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
