package com.careernestVRP.backend.controller;

import com.careernestVRP.backend.dto.AuthTokenResponse;
import com.careernestVRP.backend.dto.ForgotPasswordRequest;
import com.careernestVRP.backend.dto.LoginRequest;
import com.careernestVRP.backend.dto.ResetPasswordRequest;
import com.careernestVRP.backend.dto.SignupRequest;
import com.careernestVRP.backend.dto.TokenRefreshRequest;
import com.careernestVRP.backend.model.RefreshToken;
import com.careernestVRP.backend.model.User;
import com.careernestVRP.backend.repository.UserRepository;
import com.careernestVRP.backend.security.JwtUtils;
import com.careernestVRP.backend.service.RefreshTokenService;
import com.careernestVRP.backend.service.TwilioSmsService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*", maxAge = 3600)
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);
    private static final Set<String> ALLOWED_ROLES = Set.of("JOB_SEEKER", "EMPLOYER");
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$");
    private static final long OTP_TTL_SECONDS = 300;
    private static final SecureRandom RANDOM = new SecureRandom();

    private record OtpEntry(String code, Instant expiresAt, boolean verified) {}

    private final Map<String, OtpEntry> otpStore = new ConcurrentHashMap<>();
    private final Map<String, OtpEntry> emailOtpStore = new ConcurrentHashMap<>();
    private final Map<String, OtpEntry> resetOtpStore = new ConcurrentHashMap<>();

    @Autowired
    AuthenticationManager authenticationManager;

    @Autowired
    UserRepository userRepository;

    @Autowired
    PasswordEncoder encoder;

    @Autowired
    JwtUtils jwtUtils;

    @Autowired
    RefreshTokenService refreshTokenService;

    @Autowired
    TwilioSmsService twilioSmsService;

    @Autowired
    ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.username:}")
    private String mailFrom;

    @PostMapping("/send-email-otp")
    public ResponseEntity<?> sendEmailOtp(@RequestBody Map<String, String> payload) {
        String normalizedEmail = normalizeEmail(payload != null ? payload.get("email") : null);
        if (normalizedEmail == null || !EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
            return ResponseEntity.badRequest()
                    .body("Error: Valid email address is required.");
        }

        if (userRepository.existsByEmail(normalizedEmail)) {
            return ResponseEntity.badRequest()
                    .body("Error: Email is already in use!");
        }

        String otp = String.format(Locale.ROOT, "%06d", RANDOM.nextInt(1_000_000));
        emailOtpStore.put(normalizedEmail, new OtpEntry(otp, Instant.now().plusSeconds(OTP_TTL_SECONDS), false));

        boolean sentViaMail = sendOtpEmail(normalizedEmail, otp);
        if (sentViaMail) {
            return ResponseEntity.ok("Verification OTP sent to your email. Valid for 5 minutes.");
        }

        // Local dev fallback if SMTP mail sender is not configured in current environment
        return ResponseEntity.ok(Map.of(
                "message", "Email OTP generated (mail provider not configured in current environment).",
                "devOtp", otp
        ));
    }

    @PostMapping("/verify-email-otp")
    public ResponseEntity<?> verifyEmailOtp(@RequestBody Map<String, String> payload) {
        String normalizedEmail = normalizeEmail(payload != null ? payload.get("email") : null);
        String code = payload != null ? payload.get("otp") : null;

        if (normalizedEmail == null || code == null || code.isBlank()) {
            return ResponseEntity.badRequest().body("Error: Email and OTP are required.");
        }

        OtpEntry entry = emailOtpStore.get(normalizedEmail);
        if (entry == null || Instant.now().isAfter(entry.expiresAt())) {
            emailOtpStore.remove(normalizedEmail);
            return ResponseEntity.badRequest().body("Error: Email OTP has expired or was not requested.");
        }

        if (!entry.code().equals(code.trim())) {
            return ResponseEntity.badRequest().body("Error: Invalid email OTP code.");
        }

        emailOtpStore.put(normalizedEmail, new OtpEntry(entry.code(), entry.expiresAt(), true));
        return ResponseEntity.ok("Email verified successfully.");
    }

    @PostMapping("/send-otp")
    public ResponseEntity<?> sendOtp(@RequestBody Map<String, String> payload) {
        String rawPhone = payload != null ? payload.get("phone") : null;
        String normalizedPhone = normalizeFullPhone(rawPhone);
        if (normalizedPhone == null) {
            return ResponseEntity.badRequest()
                    .body("Error: Valid country code and 10-digit phone number are required.");
        }

        String otp = String.format(Locale.ROOT, "%06d", RANDOM.nextInt(1_000_000));
        otpStore.put(normalizedPhone, new OtpEntry(otp, Instant.now().plusSeconds(OTP_TTL_SECONDS), false));

        boolean sentViaTwilio = twilioSmsService.sendOtpSms(normalizedPhone, otp);
        if (sentViaTwilio) {
            return ResponseEntity.ok("OTP sent via SMS. Valid for 5 minutes.");
        }

        // Local dev fallback if Twilio SMS is disabled in application.yaml
        return ResponseEntity.ok(Map.of(
                "message", "OTP generated (SMS provider inactive in current environment).",
                "devOtp", otp
        ));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> payload) {
        String rawPhone = payload != null ? payload.get("phone") : null;
        String code = payload != null ? payload.get("otp") : null;
        String normalizedPhone = normalizeFullPhone(rawPhone);

        if (normalizedPhone == null || code == null || code.isBlank()) {
            return ResponseEntity.badRequest().body("Error: Phone number and OTP are required.");
        }

        OtpEntry entry = otpStore.get(normalizedPhone);
        if (entry == null || Instant.now().isAfter(entry.expiresAt())) {
            otpStore.remove(normalizedPhone);
            return ResponseEntity.badRequest().body("Error: OTP has expired or was not requested.");
        }

        if (!entry.code().equals(code.trim())) {
            return ResponseEntity.badRequest().body("Error: Invalid OTP code.");
        }

        otpStore.put(normalizedPhone, new OtpEntry(entry.code(), entry.expiresAt(), true));
        return ResponseEntity.ok("Phone number verified successfully.");
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody ForgotPasswordRequest request) {
        String channel = request != null && request.getChannel() != null
                ? request.getChannel().trim().toUpperCase(Locale.ROOT)
                : "EMAIL";

        if ("PHONE".equals(channel)) {
            String normalizedPhone = normalizeFullPhone(request != null ? request.getPhone() : null);
            if (normalizedPhone == null) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Valid country code and 10-digit phone number are required."));
            }

            String otp = String.format(Locale.ROOT, "%06d", RANDOM.nextInt(1_000_000));
            resetOtpStore.put("PHONE:" + normalizedPhone,
                    new OtpEntry(otp, Instant.now().plusSeconds(OTP_TTL_SECONDS), false));

            boolean userExists = userRepository.findByPhone(normalizedPhone).isPresent();
            boolean sentViaTwilio = userExists && twilioSmsService.sendOtpSms(
                    normalizedPhone,
                    "Your CareerNest password reset code is: " + otp + " (valid for 5 minutes)."
            );

            if (sentViaTwilio) {
                return ResponseEntity.ok(Map.of(
                        "message", "If an account exists for this number, a reset code has been sent."
                ));
            }

            return ResponseEntity.ok(Map.of(
                    "message", "Reset code generated (SMS provider inactive in current environment).",
                    "devOtp", otp
            ));
        }

        String normalizedEmail = normalizeEmail(request != null ? request.getEmail() : null);
        if (normalizedEmail == null || !EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Please enter a valid email address."));
        }

        String otp = String.format(Locale.ROOT, "%06d", RANDOM.nextInt(1_000_000));
        resetOtpStore.put("EMAIL:" + normalizedEmail,
                new OtpEntry(otp, Instant.now().plusSeconds(OTP_TTL_SECONDS), false));

        boolean userExists = userRepository.findByEmail(normalizedEmail).isPresent();
        boolean sentViaMail = userExists && sendResetOtpEmail(normalizedEmail, otp);

        if (sentViaMail) {
            return ResponseEntity.ok(Map.of(
                    "message", "If an account exists for this email, a reset OTP has been sent."
            ));
        }

        return ResponseEntity.ok(Map.of(
                "message", "Reset OTP generated (mail provider not configured in current environment).",
                "devOtp", otp
        ));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody ResetPasswordRequest request) {
        if (request == null || request.getOtp() == null || request.getOtp().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Reset OTP is required."));
        }

        String passwordError = validatePasswordRules(request.getNewPassword());
        if (passwordError != null) {
            return ResponseEntity.badRequest().body(Map.of("message", passwordError));
        }

        String channel = request.getChannel() != null
                ? request.getChannel().trim().toUpperCase(Locale.ROOT)
                : "EMAIL";

        String storeKey;
        User targetUser;

        if ("PHONE".equals(channel)) {
            String normalizedPhone = normalizeFullPhone(request.getPhone());
            if (normalizedPhone == null) {
                return ResponseEntity.badRequest().body(Map.of("message", "Valid phone number is required."));
            }
            storeKey = "PHONE:" + normalizedPhone;
            targetUser = userRepository.findByPhone(normalizedPhone).orElse(null);
        } else {
            String normalizedEmail = normalizeEmail(request.getEmail());
            if (normalizedEmail == null || !EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Valid email address is required."));
            }
            storeKey = "EMAIL:" + normalizedEmail;
            targetUser = userRepository.findByEmail(normalizedEmail).orElse(null);
        }

        OtpEntry entry = resetOtpStore.get(storeKey);
        if (entry == null || Instant.now().isAfter(entry.expiresAt())) {
            resetOtpStore.remove(storeKey);
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Reset OTP has expired or was not requested."));
        }

        if (!entry.code().equals(request.getOtp().trim())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid reset OTP."));
        }

        if (targetUser == null) {
            resetOtpStore.remove(storeKey);
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "No account found matching those details."));
        }

        targetUser.setPassword(encoder.encode(request.getNewPassword()));
        userRepository.save(targetUser);
        resetOtpStore.remove(storeKey);

        return ResponseEntity.ok(Map.of("message", "Password reset successful. You can now sign in."));
    }

    @PostMapping("/signin")
    public ResponseEntity<?> authenticateUser(@RequestBody LoginRequest loginRequest) {
        String normalizedEmail = normalizeEmail(loginRequest.getEmail());

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, loginRequest.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + normalizedEmail));

        String accessToken = jwtUtils.generateAccessToken(normalizedEmail, user.getRole());
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(normalizedEmail);

        return ResponseEntity.ok(new AuthTokenResponse(
                accessToken,
                refreshToken.getToken(),
                "Bearer",
                user.getEmail(),
                user.getRole(),
                user.getName()
        ));
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refreshAccessToken(@RequestBody TokenRefreshRequest request) {
        try {
            RefreshToken verifiedToken = refreshTokenService.verifyAndGet(request.getRefreshToken());
            String email = verifiedToken.getUserEmail();
            String role = userRepository.findByEmail(email)
                    .map(User::getRole)
                    .orElse(null);
            String newAccessToken = jwtUtils.generateAccessToken(email, role);

            return ResponseEntity.ok(new AuthTokenResponse(
                    newAccessToken,
                    verifiedToken.getToken(),
                    "Bearer"
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Error: " + e.getMessage());
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logoutUser(@RequestBody TokenRefreshRequest request) {
        if (request.getRefreshToken() != null && !request.getRefreshToken().isBlank()) {
            refreshTokenService.revokeToken(request.getRefreshToken());
        }
        return ResponseEntity.ok("Logged out successfully. Refresh token revoked.");
    }

    @PostMapping("/signup")
    public ResponseEntity<?> registerUser(@RequestBody SignupRequest signupRequest) {
        if (signupRequest.getName() == null || signupRequest.getName().isBlank()) {
            return ResponseEntity.badRequest().body("Error: Full name is required!");
        }

        String normalizedEmail = normalizeEmail(signupRequest.getEmail());
        if (normalizedEmail == null || normalizedEmail.isBlank()) {
            return ResponseEntity.badRequest().body("Error: Email is required!");
        }

        if (userRepository.existsByEmail(normalizedEmail)) {
            return ResponseEntity.badRequest().body("Error: Email is already in use!");
        }

        OtpEntry emailOtpEntry = emailOtpStore.get(normalizedEmail);
        boolean isEmailVerifiedInStore = emailOtpEntry != null && emailOtpEntry.verified();
        if (!isEmailVerifiedInStore && !Boolean.TRUE.equals(signupRequest.getEmailVerified())) {
            return ResponseEntity.badRequest().body("Error: Please verify your email address with OTP first!");
        }

        String passwordError = validatePasswordRules(signupRequest.getPassword());
        if (passwordError != null) {
            return ResponseEntity.badRequest().body("Error: " + passwordError);
        }

        String normalizedRole = normalizeAndValidateRole(signupRequest.getRole());
        if (normalizedRole == null) {
            return ResponseEntity.badRequest()
                    .body("Error: Invalid role! Allowed roles are JOB_SEEKER and EMPLOYER.");
        }

        if (!Boolean.TRUE.equals(signupRequest.getTermsAccepted())) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "You must accept the Terms & Conditions to register."));
        }

        SignupRequest.AddressDto addrDto = signupRequest.getAddress();
        if (addrDto == null || addrDto.getAddressLine1() == null || addrDto.getAddressLine1().isBlank()) {
            return ResponseEntity.badRequest().body("Error: Address Line 1 is required!");
        }

        String normalizedPhone = normalizeFullPhone(signupRequest.getPhone());
        String tenDigit = signupRequest.getPhoneNumber() != null
                ? signupRequest.getPhoneNumber().replaceAll("\\D", "")
                : "";
        String countryCode = (signupRequest.getCountryCode() != null && !signupRequest.getCountryCode().isBlank())
                ? signupRequest.getCountryCode().trim()
                : "+91";

        if (normalizedPhone == null && tenDigit.length() == 10) {
            normalizedPhone = (countryCode.startsWith("+") ? countryCode : "+" + countryCode) + tenDigit;
        }

        if (normalizedPhone == null) {
            return ResponseEntity.badRequest().body("Error: Valid 10-digit phone number is required!");
        }

        OtpEntry otpEntry = otpStore.get(normalizedPhone);
        boolean isVerifiedInStore = otpEntry != null && otpEntry.verified();
        if (!isVerifiedInStore && !Boolean.TRUE.equals(signupRequest.getPhoneVerified())) {
            return ResponseEntity.badRequest().body("Error: Please verify your phone number first!");
        }

        User.Address address = new User.Address(
                addrDto.getAddressLine1().trim(),
                addrDto.getAddressLine2() != null ? addrDto.getAddressLine2().trim() : "",
                addrDto.getCountry() != null ? addrDto.getCountry().trim() : "",
                addrDto.getState() != null ? addrDto.getState().trim() : "",
                addrDto.getCity() != null ? addrDto.getCity().trim() : "",
                addrDto.getPincode() != null ? addrDto.getPincode().trim() : ""
        );

        User user = new User();
        user.setName(signupRequest.getName().trim());
        user.setEmail(normalizedEmail);
        user.setPassword(encoder.encode(signupRequest.getPassword()));
        user.setRole(normalizedRole);
        user.setCountryCode(countryCode);
        user.setPhoneNumber(tenDigit.length() == 10 ? tenDigit : normalizedPhone);
        user.setPhone(normalizedPhone);
        user.setPhoneVerified(true);
        user.setAddress(address);
        user.setTermsAccepted(true);
        user.setTermsAcceptedAt(Instant.now());
        user.setTermsVersion(
                signupRequest.getTermsVersion() != null && !signupRequest.getTermsVersion().isBlank()
                        ? signupRequest.getTermsVersion().trim()
                        : "1.0"
        );

        userRepository.save(user);
        otpStore.remove(normalizedPhone);
        emailOtpStore.remove(normalizedEmail);

        return ResponseEntity.ok("User registered successfully!");
    }

    private boolean sendOtpEmail(String toEmail, String otp) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null || mailFrom == null || mailFrom.isBlank()) {
            return false;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(mailFrom);
            message.setTo(toEmail);
            message.setSubject("CareerNest Verification Code");
            message.setText("Your CareerNest email verification OTP is: " + otp + "\n\nThis code is valid for 5 minutes.");
            mailSender.send(message);
            return true;
        } catch (Exception ex) {
            log.warn("Failed to send OTP email to {}: {}", toEmail, ex.getMessage());
            return false;
        }
    }

    private boolean sendResetOtpEmail(String toEmail, String otp) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null || mailFrom == null || mailFrom.isBlank()) {
            return false;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(mailFrom);
            message.setTo(toEmail);
            message.setSubject("CareerNest Password Reset OTP");
            message.setText("Your CareerNest password reset OTP is: " + otp + "\n\nThis code is valid for 5 minutes.");
            mailSender.send(message);
            return true;
        } catch (Exception ex) {
            log.warn("Failed to send reset OTP email to {}: {}", toEmail, ex.getMessage());
            return false;
        }
    }

    private String validatePasswordRules(String password) {
        if (password == null || password.isEmpty()) return "Password is required.";
        if (password.length() < 8) return "Password must be at least 8 characters long.";
        if (password.length() > 20) return "Password must be at most 20 characters long.";
        if (!password.matches(".*[A-Z].*")) return "Password must contain at least one capital letter.";
        if (!password.matches(".*(?:\\d.*){2,}.*")) return "Password must contain at least two numbers.";
        if (!password.matches(".*[^A-Za-z0-9].*")) return "Password must contain at least one symbol.";
        return null;
    }

    private String normalizeFullPhone(String rawPhone) {
        if (rawPhone == null || rawPhone.isBlank()) return null;
        String trimmed = rawPhone.trim();
        if (trimmed.startsWith("+")) {
            String digits = "+" + trimmed.substring(1).replaceAll("\\D", "");
            return digits.length() >= 11 ? digits : null;
        }
        String digits = trimmed.replaceAll("\\D", "");
        return digits.length() == 10 ? "+91" + digits : (digits.length() >= 11 ? "+" + digits : null);
    }

    private String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizeAndValidateRole(String role) {
        if (role == null || role.isBlank()) {
            return "JOB_SEEKER";
        }
        String candidate = role.trim().toUpperCase(Locale.ROOT);
        return ALLOWED_ROLES.contains(candidate) ? candidate : null;
    }
}