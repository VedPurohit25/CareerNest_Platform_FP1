package com.careernestVRP.backend.dto;

import lombok.Data;

@Data
public class SignupRequest {
    private String name;
    private String email;
    private Boolean emailVerified;
    private String password;
    private String role; // "JOB_SEEKER" or "EMPLOYER"
    private String countryCode;
    private String phoneNumber;
    private String phone;
    private Boolean phoneVerified;
    private Boolean termsAccepted;
    private String termsVersion;
    private AddressDto address;

    @Data
    public static class AddressDto {
        private String addressLine1;
        private String addressLine2;
        private String country;
        private String state;
        private String city;
        private String pincode;
    }
}