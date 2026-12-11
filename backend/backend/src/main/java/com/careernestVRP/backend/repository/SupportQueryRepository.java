package com.careernestVRP.backend.repository;

import com.careernestVRP.backend.model.SupportQuery;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface SupportQueryRepository extends MongoRepository<SupportQuery, String> {
    List<SupportQuery> findBySenderEmailOrderByCreatedAtDesc(String senderEmail);
    List<SupportQuery> findByTargetEmployerEmailOrderByCreatedAtDesc(String targetEmployerEmail);
}
