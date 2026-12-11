package com.careernestVRP.backend.controller;

import com.careernestVRP.backend.model.EmployerProfile;
import com.careernestVRP.backend.model.User;
import com.careernestVRP.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/employer/profile")
@CrossOrigin(origins = "*", maxAge = 3600)
public class EmployerProfileController {

    @Autowired
    private UserRepository userRepository;

    @GetMapping
    public ResponseEntity<?> getEmployerProfile(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            return ResponseEntity.status(401).body("Unauthorized");
        }

        return userRepository.findByEmail(authentication.getName())
                .map(user -> ResponseEntity.ok(toResponse(user)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping
    public ResponseEntity<?> updateEmployerProfile(
            Authentication authentication,
            @RequestBody Map<String, Object> payload
    ) {
        if (authentication == null || authentication.getName() == null) {
            return ResponseEntity.status(401).body("Unauthorized");
        }

        return userRepository.findByEmail(authentication.getName())
                .map(user -> {
                    if (payload.get("name") != null) {
                        String name = String.valueOf(payload.get("name")).trim();
                        if (!name.isEmpty()) {
                            user.setName(name);
                        }
                    }

                    if (payload.get("phone") != null) {
                        String phone = String.valueOf(payload.get("phone")).trim();
                        user.setPhoneNumber(phone);
                        if (user.getPhone() == null || user.getPhone().isBlank()) {
                            user.setPhone(phone);
                        }
                    }

                    EmployerProfile existing = user.getEmployerProfile() != null
                            ? user.getEmployerProfile()
                            : new EmployerProfile();

                    Object profileObj = payload.get("employerProfile");
                    if (profileObj instanceof Map<?, ?> p) {
                        existing.setCompanyName(asString(p.get("companyName"), existing.getCompanyName()));
                        existing.setDesignation(asString(p.get("designation"), existing.getDesignation()));
                        existing.setDepartment(asString(p.get("department"), existing.getDepartment()));
                        existing.setIndustry(asString(p.get("industry"), existing.getIndustry()));
                        existing.setCompanySize(asString(p.get("companySize"), existing.getCompanySize()));
                        existing.setLocation(asString(p.get("location"), existing.getLocation()));
                        existing.setWebsiteUrl(asString(p.get("websiteUrl"), existing.getWebsiteUrl()));
                        existing.setLinkedinUrl(asString(p.get("linkedinUrl"), existing.getLinkedinUrl()));
                        existing.setCompanyBio(asString(p.get("companyBio"), existing.getCompanyBio()));
                        existing.setAvatarUrl(asString(p.get("avatarUrl"), existing.getAvatarUrl()));

                        if (p.get("hiringFocus") instanceof Iterable<?> list) {
                            ArrayList<String> focus = new ArrayList<>();
                            for (Object item : list) {
                                if (item != null && !String.valueOf(item).isBlank()) {
                                    focus.add(String.valueOf(item).trim());
                                }
                            }
                            existing.setHiringFocus(focus);
                        }
                    }

                    user.setEmployerProfile(existing);
                    User saved = userRepository.save(user);
                    return ResponseEntity.ok(toResponse(saved));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    private Map<String, Object> toResponse(User user) {
        EmployerProfile ep = user.getEmployerProfile() != null
                ? user.getEmployerProfile()
                : new EmployerProfile();

        String resolvedPhone = (user.getPhone() != null && !user.getPhone().isBlank())
                ? user.getPhone()
                : user.getPhoneNumber();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("id", user.getId());
        res.put("name", user.getName());
        res.put("email", user.getEmail());
        res.put("phone", resolvedPhone);
        res.put("role", user.getRole());
        res.put("employerProfile", ep);
        return res;
    }

    private String asString(Object val, String fallback) {
        return val != null ? String.valueOf(val).trim() : fallback;
    }
}