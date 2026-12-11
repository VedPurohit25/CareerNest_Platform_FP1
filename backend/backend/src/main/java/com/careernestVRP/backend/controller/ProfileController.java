package com.careernestVRP.backend.controller;

import com.careernestVRP.backend.dto.ProfileRequest;
import com.careernestVRP.backend.model.User;
import com.careernestVRP.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@RestController
@RequestMapping("/api/profile")
@CrossOrigin(origins = "*", maxAge = 3600)
public class ProfileController {

    private static final Set<String> ALLOWED_EXPERIENCE_TYPES = Set.of("FULL_TIME", "INTERNSHIP");

    @Autowired
    UserRepository userRepository;

    @GetMapping
    public ResponseEntity<?> getMyProfile(Authentication authentication) {
        AuthLookup lookup = lookupUser(authentication);
        if (lookup.errorResponse() != null) {
            return lookup.errorResponse();
        }

        User user = lookup.user();
        if (user.getProfile() == null) {
            user.setProfile(new User.JobSeekerProfile());
        }

        return ResponseEntity.ok(buildProfilePayload(user));
    }

    @PutMapping
    public ResponseEntity<?> updateMyProfile(
            Authentication authentication,
            @RequestBody ProfileRequest request
    ) {
        AuthLookup lookup = lookupUser(authentication);
        if (lookup.errorResponse() != null) {
            return lookup.errorResponse();
        }

        if (request == null) {
            return ResponseEntity.badRequest().body("Error: Profile payload is required.");
        }

        User user = lookup.user();
        if (!"JOB_SEEKER".equalsIgnoreCase(user.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Error: Only JOB_SEEKER accounts can update a job seeker profile.");
        }

        if (request.getName() != null && !request.getName().isBlank()) {
            user.setName(request.getName().trim());
        }

        if (request.getAddress() != null) {
            User.Address addr = request.getAddress();
            if (addr.getAddressLine1() == null || addr.getAddressLine1().isBlank()) {
                return ResponseEntity.badRequest().body("Error: Address Line 1 is required.");
            }
            user.setAddress(new User.Address(
                    addr.getAddressLine1().trim(),
                    safeTrim(addr.getAddressLine2()),
                    safeTrim(addr.getCountry()),
                    safeTrim(addr.getState()),
                    safeTrim(addr.getCity()),
                    safeTrim(addr.getPincode())
            ));
        }

        String linkedinUrl = safeTrim(request.getLinkedinUrl());
        if (!linkedinUrl.isEmpty() && !isValidUrl(linkedinUrl)) {
            return ResponseEntity.badRequest().body("Error: Please provide a valid LinkedIn URL.");
        }

        String avatarUrl = safeTrim(request.getAvatarUrl());
        if (!avatarUrl.isEmpty() && !isValidUrlOrDataImage(avatarUrl)) {
            return ResponseEntity.badRequest().body("Error: Invalid photo URL or image data.");
        }

        String resumeUrl = safeTrim(request.getResumeUrl());
        if (!resumeUrl.isEmpty() && !isValidUrlOrDataDoc(resumeUrl)) {
            return ResponseEntity.badRequest().body("Error: Invalid resume link or file.");
        }

        List<User.ExperienceEntry> normalizedExperience = new ArrayList<>();
        if (request.getExperience() != null) {
            for (User.ExperienceEntry exp : request.getExperience()) {
                if (exp == null) continue;
                String expType = exp.getType() != null ? exp.getType().trim().toUpperCase(Locale.ROOT) : "FULL_TIME";
                if (!ALLOWED_EXPERIENCE_TYPES.contains(expType)) {
                    return ResponseEntity.badRequest()
                            .body("Error: Experience type must be FULL_TIME or INTERNSHIP.");
                }
                normalizedExperience.add(new User.ExperienceEntry(
                        expType,
                        safeTrim(exp.getCompany()),
                        safeTrim(exp.getRoleTitle()),
                        safeTrim(exp.getStartDate()),
                        safeTrim(exp.getEndDate()),
                        exp.isCurrent(),
                        safeTrim(exp.getDescription())
                ));
            }
        }

        User.JobSeekerProfile profile = new User.JobSeekerProfile(
                avatarUrl,
                linkedinUrl,
                resumeUrl,
                safeTrim(request.getResumeFileName()),
                normalizeSkills(request.getSkills()),
                normalizeEducation(request.getEducation()),
                normalizedExperience,
                normalizeProjects(request.getProjects()),
                normalizeCertifications(request.getCertifications())
        );

        user.setProfile(profile);
        userRepository.save(user);

        return ResponseEntity.ok(buildProfilePayload(user));
    }

    private AuthLookup lookupUser(Authentication authentication) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            return new AuthLookup(null, ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Error: Authentication required."));
        }
        String email = authentication.getName().trim().toLowerCase(Locale.ROOT);
        Optional<User> userOpt = userRepository.findByEmail(email);
        if (userOpt.isEmpty()) {
            return new AuthLookup(null, ResponseEntity.status(HttpStatus.NOT_FOUND).body("Error: User not found."));
        }
        return new AuthLookup(userOpt.get(), null);
    }

    private record AuthLookup(User user, ResponseEntity<?> errorResponse) {}

    private List<String> normalizeSkills(List<String> rawSkills) {
        List<String> result = new ArrayList<>();
        if (rawSkills == null) return result;
        for (String skill : rawSkills) {
            String trimmed = safeTrim(skill);
            if (!trimmed.isEmpty() && !result.contains(trimmed)) {
                result.add(trimmed);
            }
        }
        return result;
    }

    private List<User.EducationEntry> normalizeEducation(List<User.EducationEntry> rawEducation) {
        List<User.EducationEntry> result = new ArrayList<>();
        if (rawEducation == null) return result;
        for (User.EducationEntry edu : rawEducation) {
            if (edu == null) continue;
            result.add(new User.EducationEntry(
                    safeTrim(edu.getInstitution()),
                    safeTrim(edu.getDegree()),
                    safeTrim(edu.getFieldOfStudy()),
                    safeTrim(edu.getStartYear()),
                    safeTrim(edu.getEndYear()),
                    safeTrim(edu.getGrade())
            ));
        }
        return result;
    }

    private List<User.ProjectEntry> normalizeProjects(List<User.ProjectEntry> rawProjects) {
        List<User.ProjectEntry> result = new ArrayList<>();
        if (rawProjects == null) return result;
        for (User.ProjectEntry proj : rawProjects) {
            if (proj == null) continue;
            List<String> techList = new ArrayList<>();
            if (proj.getTechStack() != null) {
                for (String t : proj.getTechStack()) {
                    String trimmed = safeTrim(t);
                    if (!trimmed.isEmpty()) techList.add(trimmed);
                }
            }
            result.add(new User.ProjectEntry(
                    safeTrim(proj.getTitle()),
                    safeTrim(proj.getDescription()),
                    techList,
                    safeTrim(proj.getRepoUrl()),
                    safeTrim(proj.getLiveUrl())
            ));
        }
        return result;
    }

    private List<User.CertificationEntry> normalizeCertifications(List<User.CertificationEntry> rawCerts) {
        List<User.CertificationEntry> result = new ArrayList<>();
        if (rawCerts == null) return result;
        for (User.CertificationEntry cert : rawCerts) {
            if (cert == null) continue;
            result.add(new User.CertificationEntry(
                    safeTrim(cert.getName()),
                    safeTrim(cert.getIssuer()),
                    safeTrim(cert.getIssueDate()),
                    safeTrim(cert.getCredentialUrl())
            ));
        }
        return result;
    }

    private Map<String, Object> buildProfilePayload(User user) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("id", user.getId());
        response.put("name", user.getName());
        response.put("email", user.getEmail());
        response.put("role", user.getRole());
        response.put("countryCode", user.getCountryCode());
        response.put("phoneNumber", user.getPhoneNumber());
        response.put("phone", user.getPhone());
        response.put("phoneVerified", user.isPhoneVerified());
        response.put("address", user.getAddress());
        response.put("profile", user.getProfile());
        return response;
    }

    private String safeTrim(String value) {
        return value == null ? "" : value.trim();
    }

    private boolean isValidUrl(String value) {
        return value.startsWith("https://") || value.startsWith("http://");
    }

    private boolean isValidUrlOrDataImage(String value) {
        return isValidUrl(value) || value.startsWith("data:image/");
    }

    private boolean isValidUrlOrDataDoc(String value) {
        return isValidUrl(value)
                || value.startsWith("data:application/pdf")
                || value.startsWith("data:application/vnd.openxmlformats-officedocument")
                || value.startsWith("data:application/msword");
    }
}