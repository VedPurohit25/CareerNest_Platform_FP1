package com.careernestVRP.backend.dto;

import lombok.Data;
import java.util.List;

@Data
public class JobRequest {
    private String title;
    private String description;
    private String company;
    private String location;
    private String salary;
    private String jobType; // e.g., "FULL_TIME", "PART_TIME", "REMOTE"
    private List<String> requirements;
}