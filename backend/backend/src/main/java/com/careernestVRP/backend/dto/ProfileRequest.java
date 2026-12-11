package com.careernestVRP.backend.dto;

import com.careernestVRP.backend.model.User;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProfileRequest {

    private String name;
    private User.Address address;
    private String avatarUrl;
    private String linkedinUrl;
    private String resumeUrl;
    private String resumeFileName;
    private List<String> skills = new ArrayList<>();
    private List<User.EducationEntry> education = new ArrayList<>();
    private List<User.ExperienceEntry> experience = new ArrayList<>();
    private List<User.ProjectEntry> projects = new ArrayList<>();
    private List<User.CertificationEntry> certifications = new ArrayList<>();
}