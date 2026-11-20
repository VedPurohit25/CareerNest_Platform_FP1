package com.careernestVRP.backend.event;

public record ApplicationSubmittedEvent(
        String applicantName,
        String applicantEmail,
        String phoneNumber,
        String jobTitle,
        String companyName
) {}
