package com.careernestVRP.backend.repository;

import com.careernestVRP.backend.model.Application;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface ApplicationRepository extends MongoRepository<Application, String> {
    List<Application> findByJobId(String jobId);
    List<Application> findByApplicantEmail(String applicantEmail);
    List<Application> findByIssueReportedTrue();
    List<Application> findByAskingForMoneyTrue();
    void deleteByJobId(String jobId);
}