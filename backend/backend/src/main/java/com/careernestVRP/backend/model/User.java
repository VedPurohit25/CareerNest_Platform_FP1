package com.careernestVRP.backend.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    private String id;

    private String name;
    private String email;
    private String password;

    // Role can be "JOB_SEEKER" or "EMPLOYER"
    private String role;

    private String countryCode;
    private String phoneNumber; // 10-digit local number
    private String phone;       // Full E.164-style number e.g. +919876543210
    private boolean phoneVerified;

    // Terms & Conditions consent (required for JOB_SEEKER and EMPLOYER)
    private boolean termsAccepted;
    private Instant termsAcceptedAt;
    private String termsVersion;

    // Account & notification preferences
    private boolean emailNotifications = true;
    private boolean smsNotifications = true;
    private boolean profilePublic = true;

    private Address address;

    private JobSeekerProfile profile = new JobSeekerProfile();

    private EmployerProfile employerProfile = new EmployerProfile();

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Address {
        private String addressLine1;
        private String addressLine2;
        private String country;
        private String state;
        private String city;
        private String pincode;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class JobSeekerProfile {
        private String avatarUrl;
        private String linkedinUrl;
        private String resumeUrl;
        private String resumeFileName;
        private List<String> skills = new ArrayList<>();
        private List<EducationEntry> education = new ArrayList<>();
        private List<ExperienceEntry> experience = new ArrayList<>();
        private List<ProjectEntry> projects = new ArrayList<>();
        private List<CertificationEntry> certifications = new ArrayList<>();
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class EducationEntry {
        private String institution;
        private String degree;
        private String fieldOfStudy;
        private String startYear;
        private String endYear;
        private String grade;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ExperienceEntry {
        // "FULL_TIME" or "INTERNSHIP"
        private String type;
        private String company;
        private String roleTitle;
        private String startDate;
        private String endDate;
        private boolean current;
        private String description;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProjectEntry {
        private String title;
        private String description;
        private List<String> techStack = new ArrayList<>();
        private String repoUrl;
        private String liveUrl;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CertificationEntry {
        private String name;
        private String issuer;
        private String issueDate;
        private String credentialUrl;
    }
}