package com.careernestVRP.backend.controller;

import com.careernestVRP.backend.model.SupportQuery;
import com.careernestVRP.backend.model.User;
import com.careernestVRP.backend.repository.SupportQueryRepository;
import com.careernestVRP.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/queries")
@CrossOrigin(origins = "*", maxAge = 3600)
public class SupportQueryController {

    @Autowired
    private SupportQueryRepository supportQueryRepository;

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/contact")
    public ResponseEntity<?> submitContact(
            Authentication authentication,
            @RequestBody Map<String, Object> payload
    ) {
        return createQuery("CONTACT", authentication, payload, false);
    }

    @PostMapping("/platform")
    public ResponseEntity<?> submitPlatformQuery(
            Authentication authentication,
            @RequestBody Map<String, Object> payload
    ) {
        return createQuery("PLATFORM", authentication, payload, false);
    }

    @PostMapping("/recruiter")
    public ResponseEntity<?> submitRecruiterQuery(
            Authentication authentication,
            @RequestBody Map<String, Object> payload
    ) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            return ResponseEntity.status(401).body(Map.of("message", "Please sign in to ask a query to a recruiter."));
        }
        return createQuery("RECRUITER", authentication, payload, true);
    }

    @GetMapping("/my")
    public ResponseEntity<?> getMyQueries(Authentication authentication) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }

        String email = authentication.getName().trim().toLowerCase(Locale.ROOT);
        List<SupportQuery> sent = supportQueryRepository.findBySenderEmailOrderByCreatedAtDesc(email);

        Optional<User> userOpt = userRepository.findByEmail(email);
        boolean isEmployer = userOpt.map(u -> "EMPLOYER".equalsIgnoreCase(u.getRole())).orElse(false);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("sent", sent);
        if (isEmployer) {
            result.put("received", supportQueryRepository.findByTargetEmployerEmailOrderByCreatedAtDesc(email));
        } else {
            result.put("received", List.of());
        }
        return ResponseEntity.ok(result);
    }

    private ResponseEntity<?> createQuery(
            String queryType,
            Authentication authentication,
            Map<String, Object> payload,
            boolean requireAuthSender
    ) {
        if (payload == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Request body is required."));
        }

        String subject = asCleanString(payload.get("subject"));
        String message = asCleanString(payload.get("message"));

        if (message.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Message is required."));
        }
        if (subject.isBlank()) {
            subject = switch (queryType) {
                case "RECRUITER" -> "Recruiter Inquiry";
                case "PLATFORM" -> "Platform Support Query";
                default -> "General Contact Inquiry";
            };
        }

        SupportQuery query = new SupportQuery();
        query.setQueryType(queryType);
        query.setSubject(subject);
        query.setMessage(message);
        query.setStatus("OPEN");
        query.setCreatedAt(Instant.now());
        query.setUpdatedAt(Instant.now());

        if (authentication != null && authentication.getName() != null && !authentication.getName().isBlank()) {
            String authEmail = authentication.getName().trim().toLowerCase(Locale.ROOT);
            query.setSenderEmail(authEmail);
            Optional<User> senderOpt = userRepository.findByEmail(authEmail);
            if (senderOpt.isPresent()) {
                User sender = senderOpt.get();
                query.setSenderUserId(sender.getId());
                query.setSenderName(sender.getName() != null ? sender.getName() : authEmail);
                query.setSenderRole(sender.getRole() != null ? sender.getRole() : "JOB_SEEKER");
            } else {
                query.setSenderName(asCleanString(payload.get("name")));
                query.setSenderRole("JOB_SEEKER");
            }
        } else {
            if (requireAuthSender) {
                return ResponseEntity.status(401).body(Map.of("message", "Authentication required."));
            }
            String senderName = asCleanString(payload.get("name"));
            String senderEmail = asCleanString(payload.get("email")).toLowerCase(Locale.ROOT);
            if (senderName.isBlank() || senderEmail.isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Name and email are required when not signed in."));
            }
            query.setSenderName(senderName);
            query.setSenderEmail(senderEmail);
            query.setSenderRole("GUEST");
        }

        if ("RECRUITER".equals(queryType)) {
            String targetEmployerId = asCleanString(payload.get("targetEmployerId"));
            String targetEmployerEmail = asCleanString(payload.get("targetEmployerEmail")).toLowerCase(Locale.ROOT);
            String jobId = asCleanString(payload.get("jobId"));
            String jobTitle = asCleanString(payload.get("jobTitle"));

            if (targetEmployerEmail.isBlank() && !targetEmployerId.isBlank()) {
                userRepository.findById(targetEmployerId)
                        .ifPresent(emp -> query.setTargetEmployerEmail(
                                emp.getEmail() != null ? emp.getEmail().toLowerCase(Locale.ROOT) : ""
                        ));
            } else {
                query.setTargetEmployerEmail(targetEmployerEmail);
            }

            query.setTargetEmployerId(targetEmployerId);
            query.setJobId(jobId);
            query.setJobTitle(jobTitle);
        }

        SupportQuery saved = supportQueryRepository.save(query);
        return ResponseEntity.ok(saved);
    }

    private String asCleanString(Object val) {
        return val == null ? "" : String.valueOf(val).trim();
    }
}
