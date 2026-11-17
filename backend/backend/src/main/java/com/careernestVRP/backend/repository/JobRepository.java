package com.careernestVRP.backend.repository;

import com.careernestVRP.backend.model.Job;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface JobRepository extends MongoRepository<Job, String> {

    // Find all jobs posted by a specific employer
    List<Job> findByEmployerId(String employerId);

    // Search jobs by location or title (case-insensitive)
    List<Job> findByLocationContainingIgnoreCaseOrTitleContainingIgnoreCase(String location, String title);
}
