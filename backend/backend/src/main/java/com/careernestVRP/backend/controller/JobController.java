package com.careernestVRP.backend.controller;

import com.careernestVRP.backend.dto.JobRequest;
import com.careernestVRP.backend.model.Job;
import com.careernestVRP.backend.repository.JobRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/jobs")
@CrossOrigin(origins = "*", maxAge = 3600)
public class JobController {

    @Autowired
    JobRepository jobRepository;

    // Get all active job listings (Public endpoint)
    @GetMapping
    public ResponseEntity<List<Job>> getAllJobs() {
        List<Job> jobs = jobRepository.findAll();
        return ResponseEntity.ok(jobs);
    }

    // Search jobs by title and/or location (Public endpoint)
    @GetMapping("/search")
    public ResponseEntity<List<Job>> searchJobs(
            @RequestParam(required = false) String title,
            @RequestParam(required = false) String location) {

        List<Job> jobs;
        if (title != null && !title.isBlank() && location != null && !location.isBlank()) {
            jobs = jobRepository.findByTitleContainingIgnoreCaseAndLocationContainingIgnoreCase(title, location);
        } else if (title != null && !title.isBlank()) {
            jobs = jobRepository.findByTitleContainingIgnoreCase(title);
        } else if (location != null && !location.isBlank()) {
            jobs = jobRepository.findByLocationContainingIgnoreCase(location);
        } else {
            jobs = jobRepository.findAll();
        }

        return ResponseEntity.ok(jobs);
    }

    // Get a single job by ID (Public endpoint)
    @GetMapping("/{id}")
    public ResponseEntity<?> getJobById(@PathVariable String id) {
        return jobRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Post a new job (Employer endpoint)
    @PostMapping("/post")
    public ResponseEntity<?> postJob(@RequestBody JobRequest jobRequest) {
        Job job = new Job();
        job.setTitle(jobRequest.getTitle());
        job.setDescription(jobRequest.getDescription());
        job.setCompany(jobRequest.getCompany());
        job.setLocation(jobRequest.getLocation());
        job.setSalary(jobRequest.getSalary());
        job.setJobType(jobRequest.getJobType());
        job.setRequirements(jobRequest.getRequirements());
        job.setCreatedAt(LocalDateTime.now());

        Job savedJob = jobRepository.save(job);
        return ResponseEntity.ok(savedJob);
    }

    // Delete a job posting
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteJob(@PathVariable String id) {
        if (jobRepository.existsById(id)) {
            jobRepository.deleteById(id);
            return ResponseEntity.ok("Job deleted successfully!");
        }
        return ResponseEntity.notFound().build();
    }
}