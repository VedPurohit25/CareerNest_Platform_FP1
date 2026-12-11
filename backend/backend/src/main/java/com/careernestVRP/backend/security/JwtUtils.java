package com.careernestVRP.backend.security;

import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Component
public class JwtUtils {

    @Value("${careernest.jwt.secret}")
    private String jwtSecret;

    @Value("${careernest.jwt.access-token-expiration-ms:900000}")
    private long jwtExpirationMs;

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
    }

    // Generate short-lived Access Token from user email
    public String generateAccessToken(String email) {
        return generateAccessToken(email, null);
    }

    // Generate short-lived Access Token with optional role claim
    public String generateAccessToken(String email, String role) {
        long now = System.currentTimeMillis();
        var builder = Jwts.builder()
                .subject(email);

        if (role != null && !role.isBlank()) {
            builder.claim("role", role);
        }

        return builder
                .issuedAt(new Date(now))
                .expiration(new Date(now + jwtExpirationMs))
                .signWith(getSigningKey())
                .compact();
    }

    // Extract email from JWT token
    public String getEmailFromJwtToken(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .getSubject();
    }

    // Validate JWT token
    public boolean validateJwtToken(String authToken) {
        try {
            Jwts.parser().verifyWith(getSigningKey()).build().parseSignedClaims(authToken);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            System.err.println("Invalid JWT token: " + e.getMessage());
        }
        return false;
    }
}