package com.careernestVRP.backend.repository;

import com.careernestVRP.backend.model.Application;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ApplicationRepository extends MongoRepository<Application, String> {

    // Finding all applications submitted for a specific job (useful for employers)
    List<Application> findByJobId(String jobId);

    // Finding all applications submitted by a specific jobseeker (useful for jobseekers dashboard)
    List<Application> findBySeekerId(String seekerId);
}
