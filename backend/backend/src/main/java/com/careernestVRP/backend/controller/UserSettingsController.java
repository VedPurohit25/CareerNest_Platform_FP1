package com.careernestVRP.backend.controller;

import com.careernestVRP.backend.model.User;
import com.careernestVRP.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/settings")
@CrossOrigin(origins = "*", maxAge = 3600)
public class UserSettingsController {

    @Autowired
    private UserRepository userRepository;

    @GetMapping
    public ResponseEntity<?> getSettings(Authentication authentication) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }

        return userRepository.findByEmail(authentication.getName())
                .map(user -> ResponseEntity.ok(toSettingsMap(user)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping
    public ResponseEntity<?> updateSettings(
            Authentication authentication,
            @RequestBody Map<String, Object> payload
    ) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }

        if (payload == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Settings payload is required."));
        }

        return userRepository.findByEmail(authentication.getName())
                .map(user -> {
                    if (payload.get("emailNotifications") instanceof Boolean b) {
                        user.setEmailNotifications(b);
                    }
                    if (payload.get("smsNotifications") instanceof Boolean b) {
                        user.setSmsNotifications(b);
                    }
                    if (payload.get("profilePublic") instanceof Boolean b) {
                        user.setProfilePublic(b);
                    }

                    User saved = userRepository.save(user);
                    return ResponseEntity.ok(toSettingsMap(saved));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    private Map<String, Object> toSettingsMap(User user) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("email", user.getEmail());
        map.put("role", user.getRole());
        map.put("phoneVerified", user.isPhoneVerified());
        map.put("emailNotifications", user.isEmailNotifications());
        map.put("smsNotifications", user.isSmsNotifications());
        map.put("profilePublic", user.isProfilePublic());
        map.put("termsAccepted", user.isTermsAccepted());
        map.put("termsAcceptedAt", user.getTermsAcceptedAt());
        map.put("termsVersion", user.getTermsVersion());
        return map;
    }
}
