package com.careernestVRP.backend.service;

import com.careernestVRP.backend.event.ApplicationSubmittedEvent;
import com.twilio.Twilio;
import com.twilio.exception.ApiException;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class TwilioSmsService {

    private static final Logger log = LoggerFactory.getLogger(TwilioSmsService.class);

    @Value("${careernest.sms.enabled:false}")
    private boolean smsEnabled;

    @Value("${careernest.sms.account-sid:}")
    private String accountSid;

    @Value("${careernest.sms.auth-token:}")
    private String authToken;

    @Value("${careernest.sms.from-number:}")
    private String fromNumber;

    @Value("${careernest.sms.default-country-code:+91}")
    private String defaultCountryCode;

    private boolean twilioInitialized = false;

    @PostConstruct
    public void initTwilio() {
        if (smsEnabled && hasText(accountSid) && hasText(authToken)) {
            Twilio.init(accountSid.trim(), authToken.trim());
            twilioInitialized = true;
            log.info("Twilio SMS client initialized.");
        } else {
            log.info("Twilio SMS notifications are disabled or credentials are not set; running in safe no-op mode.");
        }
    }

    @Async("smsTaskExecutor")
    @EventListener
    public void onApplicationSubmitted(ApplicationSubmittedEvent event) {
        if (!smsEnabled) {
            return;
        }
        if (!twilioInitialized || !hasText(fromNumber)) {
            log.warn("SMS skipped for {}: Twilio client or from-number not configured.", event.applicantEmail());
            return;
        }

        String normalizedTo = normalizePhoneNumber(event.phoneNumber());
        if (normalizedTo == null) {
            log.info("SMS skipped for {}: missing or invalid phone number.", event.applicantEmail());
            return;
        }

        String body = buildApplicationConfirmationText(
                event.applicantName(),
                event.jobTitle(),
                event.companyName()
        );

        try {
            Message message = Message.creator(
                    new PhoneNumber(normalizedTo),
                    new PhoneNumber(fromNumber.trim()),
                    body
            ).create();
            log.info("SMS sent to {} (SID: {})", normalizedTo, message.getSid());
        } catch (ApiException ex) {
            log.error("Twilio API error sending SMS to {}: {}", normalizedTo, ex.getMessage());
        } catch (Exception ex) {
            log.error("Unexpected error sending SMS to {}: {}", normalizedTo, ex.getMessage());
        }
    }

    public boolean sendOtpSms(String rawPhone, String otp) {
        if (!smsEnabled || !twilioInitialized || !hasText(fromNumber)) {
            log.warn("OTP SMS skipped: Twilio SMS not enabled or not configured.");
            return false;
        }

        String normalizedTo = normalizePhoneNumber(rawPhone);
        if (normalizedTo == null) {
            log.warn("OTP SMS skipped: invalid phone number.");
            return false;
        }

        String body = String.format(
                "CareerNest verification code: %s. Valid for 5 minutes.",
                otp
        );

        try {
            Message message = Message.creator(
                    new PhoneNumber(normalizedTo),
                    new PhoneNumber(fromNumber.trim()),
                    body
            ).create();
            log.info("OTP SMS sent to {} (SID: {})", normalizedTo, message.getSid());
            return true;
        } catch (ApiException ex) {
            log.error("Twilio API error sending OTP SMS to {}: {}", normalizedTo, ex.getMessage());
            return false;
        } catch (Exception ex) {
            log.error("Unexpected error sending OTP SMS to {}: {}", normalizedTo, ex.getMessage());
            return false;
        }
    }

    private String normalizePhoneNumber(String rawPhone) {
        if (!hasText(rawPhone)) {
            return null;
        }
        String trimmed = rawPhone.trim();
        if (trimmed.startsWith("+")) {
            String digitsOnly = "+" + trimmed.substring(1).replaceAll("\\D", "");
            return digitsOnly.length() >= 10 ? digitsOnly : null;
        }
        String digits = trimmed.replaceAll("\\D", "");
        if (digits.length() == 10) {
            String prefix = hasText(defaultCountryCode) ? defaultCountryCode.trim() : "+91";
            if (!prefix.startsWith("+")) {
                prefix = "+" + prefix;
            }
            return prefix + digits;
        }
        return digits.length() >= 10 ? "+" + digits : null;
    }

    private String buildApplicationConfirmationText(String name, String jobTitle, String company) {
        String safeName = hasText(name) ? name.trim() : "Candidate";
        String safeRole = hasText(jobTitle) ? jobTitle.trim() : "a role";
        String safeCompany = hasText(company) ? company.trim() : "CareerNest";

        String text = String.format(
                "CareerNest: Hi %s, your application for %s at %s has been submitted.",
                safeName, safeRole, safeCompany
        );
        return text.length() <= 160 ? text : text.substring(0, 157) + "...";
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}