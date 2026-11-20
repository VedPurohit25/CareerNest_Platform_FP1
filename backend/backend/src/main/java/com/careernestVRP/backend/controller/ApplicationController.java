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
import java.util.List;
import java.util.Optional;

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
        Application application = new Application();
        application.setJobId(request.getJobId());
        application.setApplicantEmail(request.getApplicantEmail());
        application.setCoverLetter(request.getCoverLetter());
        application.setResumeUrl(request.getResumeUrl());
        application.setStatus("PENDING");
        application.setAppliedAt(LocalDateTime.now());

        Application savedApplication = applicationRepository.save(application);

        Optional<User> applicantOpt = userRepository.findByEmail(request.getApplicantEmail());
        Optional<Job> jobOpt = request.getJobId() != null
                ? jobRepository.findById(request.getJobId())
                : Optional.empty();

        String applicantName = applicantOpt.map(User::getName).orElse(request.getApplicantEmail());
        String phoneNumber = applicantOpt.map(User::getPhoneNumber).orElse(null);
        String jobTitle = jobOpt.map(Job::getTitle).orElse("a position");
        String companyName = jobOpt.map(Job::getCompany).orElse("CareerNest");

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

    // Getting applications submitted by a specific applicant
    @GetMapping("/applicant/{email}")
    public ResponseEntity<List<Application>> getApplicationsByApplicant(@PathVariable String email) {
        List<Application> applications = applicationRepository.findByApplicantEmail(email);
        return ResponseEntity.ok(applications);
    }
}