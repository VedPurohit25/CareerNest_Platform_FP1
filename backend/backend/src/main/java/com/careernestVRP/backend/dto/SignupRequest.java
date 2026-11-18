package com.careernestVRP.backend.dto;

import lombok.Data;

@Data
public class SignupRequest {
    private String name;
    private String email;
    private String password;
    private String role; // "JOB_SEEKER" or "EMPLOYER"
    private String phoneNumber;
}
