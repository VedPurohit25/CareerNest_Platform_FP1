package com.careernestVRP.backend.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "applications")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Application {
    @Id
    private String id;
    private String jobId;
    private String applicantEmail;
    private String coverLetter;
    private String resumeUrl;
    private String resumeFileName;
    private String status; // "PENDING", "ACCEPTED", "REJECTED"
    private LocalDateTime appliedAt;

    // Application & resume view tracking
    private boolean viewedByCompany;
    private LocalDateTime viewedAt;
    private boolean resumeViewed;
    private LocalDateTime resumeViewedAt;

    // Rejection notice & feedback loop
    private String rejectionMessage;
    private LocalDateTime rejectedAt;
    private boolean feedbackRequested;
    private String feedbackRequestNote;
    private LocalDateTime feedbackRequestedAt;
    private String feedbackReply;
    private LocalDateTime feedbackRepliedAt;

    // Issue reporting (e.g., asking for money/fees or other concerns)
    private boolean issueReported;
    private String issueCategory;
    private boolean askingForMoney;
    private String issueDescription;
    private LocalDateTime issueReportedAt;
}