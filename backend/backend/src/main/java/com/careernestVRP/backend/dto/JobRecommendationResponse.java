package com.careernestVRP.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class JobRecommendationResponse {
    private String id;
    private String title;
    private String description;
    private String company;
    private String location;
    private String salary;
    private String jobType;
    private List<String> requirements;
    private LocalDateTime createdAt;

    private List<String> matchedSkills;
    private double matchPercentage; // e.g., 75.0 means 75% of job requirements matched
    private double score;           // Combined ranking score
}
