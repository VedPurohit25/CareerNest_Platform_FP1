package com.careernestVRP.backend.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EmployerProfile {
    private String companyName;
    private String designation;
    private String department;
    private String industry;
    private String companySize;
    private String location;
    private String websiteUrl;
    private String linkedinUrl;
    private String companyBio;
    private String avatarUrl;
    private List<String> hiringFocus = new ArrayList<>();
}