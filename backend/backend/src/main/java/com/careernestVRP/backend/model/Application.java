package com.careernestVRP.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Document(collection = "applications")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Application {

    @Id
    private String id;

    private String jobId;      // The ID of the job being applied for
    private String seekerId;   // The ID of the user (jobseeker) applying

    // Status can be "PENDING", "ACCEPTED", or "REJECTED"
    private String status = "PENDING";

    private LocalDateTime appliedAt = LocalDateTime.now();
}
