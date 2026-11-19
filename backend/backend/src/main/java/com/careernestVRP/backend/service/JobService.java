package com.careernestVRP.backend.service;

import com.careernestVRP.backend.dto.JobRecommendationResponse;
import com.careernestVRP.backend.dto.JobRequest;
import com.careernestVRP.backend.dto.JobResponse;
import com.careernestVRP.backend.model.Job;
import com.careernestVRP.backend.repository.ApplicationRepository;
import com.careernestVRP.backend.repository.JobRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class JobService {

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private ApplicationRepository applicationRepository;

    public List<JobResponse> getAllJobs() {
        return jobRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<JobResponse> searchJobs(String title, String location) {
        List<Job> jobs;
        boolean hasTitle = title != null && !title.isBlank();
        boolean hasLocation = location != null && !location.isBlank();

        if (hasTitle && hasLocation) {
            jobs = jobRepository.findByTitleContainingIgnoreCaseAndLocationContainingIgnoreCase(title.trim(), location.trim());
        } else if (hasTitle) {
            jobs = jobRepository.findByTitleContainingIgnoreCase(title.trim());
        } else if (hasLocation) {
            jobs = jobRepository.findByLocationContainingIgnoreCase(location.trim());
        } else {
            jobs = jobRepository.findAll();
        }

        return jobs.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public Optional<JobResponse> getJobById(String id) {
        return jobRepository.findById(id).map(this::mapToResponse);
    }

    public JobResponse createJob(JobRequest jobRequest) {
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
        return mapToResponse(savedJob);
    }

    // Multi-document ACID transaction: deletes both the job and its applications atomically
    @Transactional
    public boolean deleteJobWithApplications(String id) {
        if (!jobRepository.existsById(id)) {
            return false;
        }
        applicationRepository.deleteByJobId(id);
        jobRepository.deleteById(id);
        return true;
    }

    public List<JobRecommendationResponse> recommendJobs(
            List<String> candidateSkills,
            String preferredLocation,
            String preferredJobType) {

        Set<String> normalizedSkills = (candidateSkills == null ? List.<String>of() : candidateSkills)
                .stream()
                .filter(s -> s != null && !s.isBlank())
                .map(s -> s.trim().toLowerCase())
                .collect(Collectors.toSet());

        String normLoc = (preferredLocation != null && !preferredLocation.isBlank())
                ? preferredLocation.trim().toLowerCase()
                : null;

        String normType = (preferredJobType != null && !preferredJobType.isBlank())
                ? preferredJobType.trim().toLowerCase()
                : null;

        List<Job> allJobs = jobRepository.findAll();

        return allJobs.stream()
                .map(job -> scoreJob(job, normalizedSkills, normLoc, normType))
                .sorted(Comparator
                        .comparingDouble(JobRecommendationResponse::getScore)
                        .reversed()
                        .thenComparing(
                                JobRecommendationResponse::getCreatedAt,
                                Comparator.nullsLast(Comparator.reverseOrder())
                        ))
                .collect(Collectors.toList());
    }

    private JobRecommendationResponse scoreJob(
            Job job,
            Set<String> normalizedSkills,
            String normLoc,
            String normType) {

        List<String> reqs = job.getRequirements() != null ? job.getRequirements() : List.of();

        List<String> matched = reqs.stream()
                .filter(req -> req != null && !req.isBlank())
                .filter(req -> {
                    String normReq = req.trim().toLowerCase();
                    return normalizedSkills.stream()
                            .anyMatch(skill -> normReq.equals(skill) || normReq.contains(skill) || skill.contains(normReq));
                })
                .distinct()
                .collect(Collectors.toList());

        double matchPercentage = reqs.isEmpty()
                ? 0.0
                : Math.round(((double) matched.size() / reqs.size()) * 1000.0) / 10.0;

        double score = matchPercentage;

        if (normLoc != null && job.getLocation() != null && job.getLocation().toLowerCase().contains(normLoc)) {
            score += 10.0;
        }
        if (normType != null && job.getJobType() != null && job.getJobType().toLowerCase().equals(normType)) {
            score += 5.0;
        }

        return new JobRecommendationResponse(
                job.getId(),
                job.getTitle(),
                job.getDescription(),
                job.getCompany(),
                job.getLocation(),
                job.getSalary(),
                job.getJobType(),
                job.getRequirements(),
                job.getCreatedAt(),
                matched,
                matchPercentage,
                score
        );
    }

    private JobResponse mapToResponse(Job job) {
        return new JobResponse(
                job.getId(),
                job.getTitle(),
                job.getDescription(),
                job.getCompany(),
                job.getLocation(),
                job.getSalary(),
                job.getJobType(),
                job.getRequirements(),
                job.getCreatedAt()
        );
    }
}