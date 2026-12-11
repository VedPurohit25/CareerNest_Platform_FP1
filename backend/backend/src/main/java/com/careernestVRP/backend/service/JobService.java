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

    public static final String MODE_DIRECT = "DIRECT";
    public static final String MODE_EXTERNAL_LINK = "EXTERNAL_LINK";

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
        String trimmedApplyUrl = jobRequest.getApplyUrl() != null ? jobRequest.getApplyUrl().trim() : null;
        String requestedMode = jobRequest.getApplicationMode() != null
                ? jobRequest.getApplicationMode().trim().toUpperCase()
                : "";

        boolean isExternal = MODE_EXTERNAL_LINK.equals(requestedMode)
                || (requestedMode.isEmpty() && trimmedApplyUrl != null && !trimmedApplyUrl.isEmpty());

        String normalizedMode;
        String normalizedApplyUrl;

        if (isExternal) {
            if (trimmedApplyUrl == null || trimmedApplyUrl.isEmpty()) {
                throw new IllegalArgumentException("External apply URL is required when application mode is EXTERNAL_LINK.");
            }
            String lowerUrl = trimmedApplyUrl.toLowerCase();
            if (!lowerUrl.startsWith("http://") && !lowerUrl.startsWith("https://")) {
                throw new IllegalArgumentException("External apply URL must start with http:// or https://");
            }
            normalizedMode = MODE_EXTERNAL_LINK;
            normalizedApplyUrl = trimmedApplyUrl;
        } else {
            normalizedMode = MODE_DIRECT;
            normalizedApplyUrl = null;
        }

        Job job = new Job();
        job.setTitle(jobRequest.getTitle());
        job.setDescription(jobRequest.getDescription());
        job.setCompany(jobRequest.getCompany());
        job.setLocation(jobRequest.getLocation());
        job.setSalary(jobRequest.getSalary());
        job.setJobType(jobRequest.getJobType());
        job.setRequirements(jobRequest.getRequirements());
        job.setApplicationMode(normalizedMode);
        job.setApplyUrl(normalizedApplyUrl);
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
                resolveApplicationMode(job),
                job.getApplyUrl(),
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
                resolveApplicationMode(job),
                job.getApplyUrl(),
                job.getCreatedAt()
        );
    }

    private String resolveApplicationMode(Job job) {
        if (MODE_EXTERNAL_LINK.equalsIgnoreCase(job.getApplicationMode())
                && job.getApplyUrl() != null
                && !job.getApplyUrl().isBlank()) {
            return MODE_EXTERNAL_LINK;
        }
        return MODE_DIRECT;
    }
}