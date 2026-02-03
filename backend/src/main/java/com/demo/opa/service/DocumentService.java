package com.demo.opa.service;

import com.demo.opa.model.Document;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * In-memory document service for demo purposes.
 * In a real application, this would connect to a database.
 */
@Service
public class DocumentService {

    private final Map<String, Document> documents = new ConcurrentHashMap<>();
    private int idCounter = 1;

    @PostConstruct
    public void init() {
        // Initialize with sample documents
        createDocument(Document.builder()
                .title("Public Announcement")
                .content("This is a public document visible to everyone.")
                .owner("admin")
                .classification("public")
                .build());

        createDocument(Document.builder()
                .title("Internal Guidelines")
                .content("These are internal company guidelines for employees.")
                .owner("admin")
                .classification("internal")
                .build());

        createDocument(Document.builder()
                .title("Confidential Report")
                .content("This is a confidential financial report. Access restricted.")
                .owner("admin")
                .classification("confidential")
                .build());

        createDocument(Document.builder()
                .title("Editor's Draft")
                .content("This is a draft document created by the editor.")
                .owner("editor")
                .classification("internal")
                .build());

        createDocument(Document.builder()
                .title("Team Meeting Notes")
                .content("Notes from the weekly team meeting.")
                .owner("editor")
                .classification("public")
                .build());
    }

    public List<Document> findAll() {
        return new ArrayList<>(documents.values());
    }

    public Optional<Document> findById(String id) {
        return Optional.ofNullable(documents.get(id));
    }

    public Document createDocument(Document document) {
        String id = String.valueOf(idCounter++);
        document.setId(id);
        document.setCreatedAt(LocalDateTime.now());
        document.setUpdatedAt(LocalDateTime.now());
        documents.put(id, document);
        return document;
    }

    public Optional<Document> updateDocument(String id, Document updatedDocument) {
        return findById(id).map(existing -> {
            existing.setTitle(updatedDocument.getTitle());
            existing.setContent(updatedDocument.getContent());
            existing.setClassification(updatedDocument.getClassification());
            existing.setUpdatedAt(LocalDateTime.now());
            return existing;
        });
    }

    public boolean deleteDocument(String id) {
        return documents.remove(id) != null;
    }

    public List<Document> findByOwner(String owner) {
        return documents.values().stream()
                .filter(doc -> doc.getOwner().equals(owner))
                .collect(Collectors.toList());
    }

    public List<Document> findByClassification(String classification) {
        return documents.values().stream()
                .filter(doc -> doc.getClassification().equals(classification))
                .collect(Collectors.toList());
    }
}
