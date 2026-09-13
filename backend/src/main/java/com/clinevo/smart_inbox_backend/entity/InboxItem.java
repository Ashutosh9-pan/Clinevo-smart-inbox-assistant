package com.clinevo.smart_inbox_backend.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "inbox_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InboxItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String sender;

    @Column(nullable = false)
    private String subject;

    private LocalDateTime emailDate;

    @Column(columnDefinition = "TEXT")
    private String body;

    private String attachmentName;

    private String attachmentType;

    private String classification;

    @Column(columnDefinition = "TEXT")
    private String classifications;

    private Double classificationConfidence;

    @Column(columnDefinition = "TEXT")
    private String classificationReason;

    @Column(columnDefinition = "TEXT")
    private String aiSummary;

    @Column(columnDefinition = "TEXT")
    private String extractedText;

    @Column(columnDefinition = "TEXT")
    private String extractedFacts;

    @Column(columnDefinition = "TEXT")
    private String sourceReferences;

    private String reviewerDecision;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}