package com.careernestVRP.backend.controller;

import com.careernestVRP.backend.dto.JobRequest;
import com.careernestVRP.backend.dto.JobResponse;
import com.careernestVRP.backend.service.JobService;
import com.careernestVRP.backend.dto.JobRecommendationResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/jobs")
@CrossOrigin(origins = "*", maxAge = 3600)
public class JobController {

    @Autowired
    private JobService jobService;

    // Get all active job listings (Public endpoint)
    @GetMapping
    public ResponseEntity<List<JobResponse>> getAllJobs() {
        return ResponseEntity.ok(jobService.getAllJobs());
    }

    // Search jobs by title and/or location (Public endpoint)
    @GetMapping("/search")
    public ResponseEntity<List<JobResponse>> searchJobs(
            @RequestParam(required = false) String title,
            @RequestParam(required = false) String location) {
        return ResponseEntity.ok(jobService.searchJobs(title, location));
    }

    // Hybrid content-based job recommendations (Public endpoint)
    @GetMapping("/recommend")
    public ResponseEntity<List<JobRecommendationResponse>> recommendJobs(
            @RequestParam(required = false) List<String> skills,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String jobType) {
        return ResponseEntity.ok(jobService.recommendJobs(skills, location, jobType));
    }

    // Get a single job by ID (Public endpoint)
    @GetMapping("/{id}")
    public ResponseEntity<?> getJobById(@PathVariable String id) {
        return jobService.getJobById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Post a new job (Employer endpoint)
    @PostMapping("/post")
    public ResponseEntity<?> postJob(@RequestBody JobRequest jobRequest) {
        try {
            return ResponseEntity.ok(jobService.createJob(jobRequest));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    // Delete a job posting and its applications atomically
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteJob(@PathVariable String id) {
        if (jobService.deleteJobWithApplications(id)) {
            return ResponseEntity.ok("Job and associated applications deleted atomically!");
        }
        return ResponseEntity.notFound().build();
    }
}