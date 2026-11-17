package com.careernestVRP.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Document(collection = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    private String id;

    private String name;
    private String email;
    private String password;

    // Role can be "JOB_SEEKER" or "EMPLOYER"
    private String role;

    private String phoneNumber; // Required for Twilio SMS notifications
}
