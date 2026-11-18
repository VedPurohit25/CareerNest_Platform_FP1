package com.careernestVRP.backend.controller;

import com.careernestVRP.backend.dto.ApplicationRequest;
import com.careernestVRP.backend.model.Application;
import com.careernestVRP.backend.repository.ApplicationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/applications")
@CrossOrigin(origins = "*", maxAge = 3600)
public class ApplicationController {

    @Autowired
    ApplicationRepository applicationRepository;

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
