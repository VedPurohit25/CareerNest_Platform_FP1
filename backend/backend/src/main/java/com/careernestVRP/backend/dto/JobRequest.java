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
    private String jobType;
    private List<String> requirements;
    private String applicationMode;
    private String applyUrl;
}