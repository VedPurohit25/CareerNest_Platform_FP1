package com.careernestVRP.backend.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "support_queries")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SupportQuery {

    @Id
    private String id;

    // "PLATFORM", "RECRUITER", or "CONTACT"
    private String queryType;

    private String senderUserId;
    private String senderEmail;
    private String senderName;
    private String senderRole; // "JOB_SEEKER", "EMPLOYER", or "GUEST"

    // Optional context for recruiter queries
    private String targetEmployerId;
    private String targetEmployerEmail;
    private String jobId;
    private String jobTitle;

    private String subject;
    private String message;

    // "OPEN", "IN_REVIEW", or "RESOLVED"
    private String status = "OPEN";
    private String responseNote;

    private Instant createdAt = Instant.now();
    private Instant updatedAt = Instant.now();
}
