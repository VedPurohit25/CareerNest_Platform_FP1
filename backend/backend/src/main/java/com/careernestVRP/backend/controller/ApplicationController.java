package com.careernestVRP.backend.controller;

import com.careernestVRP.backend.dto.ApplicationRequest;
import com.careernestVRP.backend.event.ApplicationSubmittedEvent;
import com.careernestVRP.backend.model.Application;
import com.careernestVRP.backend.model.Job;
import com.careernestVRP.backend.model.User;
import com.careernestVRP.backend.repository.ApplicationRepository;
import com.careernestVRP.backend.repository.JobRepository;
import com.careernestVRP.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/applications")
@CrossOrigin(origins = "*", maxAge = 3600)
public class ApplicationController {

    @Autowired
    private ApplicationRepository applicationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private ApplicationEventPublisher eventPublisher;

    // Applying for a job (Job Seeker endpoint)
    @PostMapping("/apply")
    public ResponseEntity<?> applyForJob(@RequestBody ApplicationRequest request) {
        Optional<User> applicantOpt = userRepository.findByEmail(request.getApplicantEmail());
        Optional<Job> jobOpt = request.getJobId() != null
                ? jobRepository.findById(request.getJobId())
                : Optional.empty();

        String jobTitle = jobOpt.map(Job::getTitle).orElse("a position");
        String companyName = jobOpt.map(Job::getCompany).orElse("CareerNest");

        Application application = new Application();
        application.setJobId(request.getJobId());
        application.setApplicantEmail(request.getApplicantEmail());
        application.setCoverLetter(request.getCoverLetter());
        application.setResumeUrl(request.getResumeUrl());
        application.setResumeFileName(request.getResumeFileName());
        application.setStatus("PENDING");
        application.setAppliedAt(LocalDateTime.now());

        // If Application model has jobTitle & companyName fields, persist them on save
        try {
            Application.class.getMethod("setJobTitle", String.class).invoke(application, jobTitle);
            Application.class.getMethod("setCompanyName", String.class).invoke(application, companyName);
        } catch (ReflectiveOperationException ignored) {
            // Handled dynamically in getApplicationsByApplicant if fields aren't on Application yet
        }

        Application savedApplication = applicationRepository.save(application);

        String applicantName = applicantOpt.map(User::getName).orElse(request.getApplicantEmail());
        String phoneNumber = applicantOpt.map(User::getPhoneNumber).orElse(null);

        eventPublisher.publishEvent(new ApplicationSubmittedEvent(
                applicantName,
                request.getApplicantEmail(),
                phoneNumber,
                jobTitle,
                companyName
        ));

        return ResponseEntity.ok(savedApplication);
    }

    // Getting all applications for a specific job (Employer endpoint)
    @GetMapping("/job/{jobId}")
    public ResponseEntity<List<Application>> getApplicationsByJob(@PathVariable String jobId) {
        List<Application> applications = applicationRepository.findByJobId(jobId);
        return ResponseEntity.ok(applications);
    }

    // Getting applications submitted by a specific applicant (enriched with jobTitle & companyName)
    @GetMapping("/applicant/{email}")
    public ResponseEntity<?> getApplicationsByApplicant(@PathVariable String email) {
        List<Application> applications = applicationRepository.findByApplicantEmail(email);

        Set<String> jobIds = applications.stream()
                .map(Application::getJobId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<String, Job> jobsById = new HashMap<>();
        if (!jobIds.isEmpty()) {
            jobRepository.findAllById(jobIds).forEach(job -> jobsById.put(job.getId(), job));
        }

        var enriched = applications.stream().map(app -> {
            Job job = app.getJobId() != null ? jobsById.get(app.getJobId()) : null;
            String title = job != null && job.getTitle() != null ? job.getTitle() : "";
            String company = job != null && job.getCompany() != null ? job.getCompany() : "";

            Map<String, Object> item = new HashMap<>();
            item.put("id", app.getId());
            item.put("jobId", app.getJobId());
            item.put("jobTitle", title);
            item.put("companyName", company);
            item.put("applicantEmail", app.getApplicantEmail());
            item.put("coverLetter", app.getCoverLetter());
            item.put("resumeUrl", app.getResumeUrl());
            item.put("resumeFileName", app.getResumeFileName());
            item.put("status", app.getStatus());
            item.put("appliedAt", app.getAppliedAt());
            item.put("viewedByCompany", app.isViewedByCompany());
            item.put("viewedAt", app.getViewedAt());
            item.put("resumeViewed", app.isResumeViewed());
            item.put("resumeViewedAt", app.getResumeViewedAt());
            item.put("rejectionMessage", app.getRejectionMessage());
            item.put("rejectedAt", app.getRejectedAt());
            item.put("feedbackRequested", app.isFeedbackRequested());
            item.put("feedbackRequestNote", app.getFeedbackRequestNote());
            item.put("feedbackRequestedAt", app.getFeedbackRequestedAt());
            item.put("feedbackReply", app.getFeedbackReply());
            item.put("feedbackRepliedAt", app.getFeedbackRepliedAt());
            item.put("issueReported", app.isIssueReported());
            item.put("issueCategory", app.getIssueCategory());
            item.put("askingForMoney", app.isAskingForMoney());
            item.put("issueDescription", app.getIssueDescription());
            item.put("issueReportedAt", app.getIssueReportedAt());
            return item;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(enriched);
    }

    // Track when company views the application
    @PostMapping("/{id}/view-application")
    public ResponseEntity<?> markApplicationViewed(@PathVariable String id) {
        return applicationRepository.findById(id)
                .map(app -> {
                    app.setViewedByCompany(true);
                    if (app.getViewedAt() == null) {
                        app.setViewedAt(LocalDateTime.now());
                    }
                    return ResponseEntity.ok(applicationRepository.save(app));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Track when company views/opens the applicant's resume
    @PostMapping("/{id}/view-resume")
    public ResponseEntity<?> markResumeViewed(@PathVariable String id) {
        return applicationRepository.findById(id)
                .map(app -> {
                    app.setViewedByCompany(true);
                    if (app.getViewedAt() == null) {
                        app.setViewedAt(LocalDateTime.now());
                    }
                    app.setResumeViewed(true);
                    if (app.getResumeViewedAt() == null) {
                        app.setResumeViewedAt(LocalDateTime.now());
                    }
                    return ResponseEntity.ok(applicationRepository.save(app));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Update status (e.g. ACCEPTED, REJECTED) and optional rejection reply/reason
    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body
    ) {
        return applicationRepository.findById(id)
                .map(app -> {
                    String status = body.get("status");
                    if (status != null && !status.isBlank()) {
                        String normalizedStatus = status.trim().toUpperCase();
                        app.setStatus(normalizedStatus);

                        if ("REJECTED".equals(normalizedStatus)) {
                            String rejectionMsg = body.getOrDefault(
                                    "rejectionMessage",
                                    body.getOrDefault("rejectionReason", "Your application is rejected.")
                            );
                            app.setRejectionMessage(rejectionMsg);
                            app.setRejectedAt(LocalDateTime.now());
                        }
                    }
                    return ResponseEntity.ok(applicationRepository.save(app));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Job seeker requests feedback on a rejected application
    @PostMapping("/{id}/feedback-request")
    public ResponseEntity<?> requestFeedback(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body
    ) {
        return applicationRepository.findById(id)
                .map(app -> {
                    String note = body != null ? body.get("message") : null;
                    app.setFeedbackRequested(true);
                    app.setFeedbackRequestNote(
                            (note != null && !note.isBlank())
                                    ? note.trim()
                                    : "Could you share feedback on why my application was rejected?"
                    );
                    app.setFeedbackRequestedAt(LocalDateTime.now());
                    return ResponseEntity.ok(applicationRepository.save(app));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Company posts feedback reply for a job seeker
    @PostMapping("/{id}/feedback-reply")
    public ResponseEntity<?> replyFeedback(
            @PathVariable String id,
            @RequestBody Map<String, String> body
    ) {
        return applicationRepository.findById(id)
                .map(app -> {
                    String reply = body.get("feedbackReply");
                    if (reply == null || reply.isBlank()) {
                        reply = body.get("message");
                    }
                    app.setFeedbackReply(reply != null ? reply.trim() : "");
                    app.setFeedbackRepliedAt(LocalDateTime.now());
                    return ResponseEntity.ok(applicationRepository.save(app));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Job seeker reports an issue (e.g., asking for money/fees or other concerns)
    @PostMapping("/{id}/report-issue")
    public ResponseEntity<?> reportIssue(
            @PathVariable String id,
            @RequestBody Map<String, Object> body
    ) {
        return applicationRepository.findById(id)
                .map(app -> {
                    String category = body.get("category") != null
                            ? String.valueOf(body.get("category"))
                            : "OTHER";
                    String description = body.get("description") != null
                            ? String.valueOf(body.get("description")).trim()
                            : "";
                    boolean askingForMoney = "ASKING_FOR_MONEY".equalsIgnoreCase(category)
                            || Boolean.TRUE.equals(body.get("askingForMoney"));

                    app.setIssueReported(true);
                    app.setIssueCategory(category);
                    app.setAskingForMoney(askingForMoney);
                    app.setIssueDescription(description);
                    app.setIssueReportedAt(LocalDateTime.now());
                    return ResponseEntity.ok(applicationRepository.save(app));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}