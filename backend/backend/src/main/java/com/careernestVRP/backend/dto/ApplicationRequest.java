package com.careernestVRP.backend.dto;

import lombok.Data;

@Data
public class ApplicationRequest {
    private String jobId;
    private String applicantEmail;
    private String coverLetter;
    private String resumeUrl;
    private String resumeFileName;
}
