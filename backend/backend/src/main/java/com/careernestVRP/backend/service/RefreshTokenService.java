package com.careernestVRP.backend.service;

import com.careernestVRP.backend.model.RefreshToken;
import com.careernestVRP.backend.repository.RefreshTokenRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;

@Service
public class RefreshTokenService {

    @Value("${careernest.jwt.refresh-token-expiration-seconds:604800}")
    private long refreshTokenExpirationSeconds;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    public RefreshToken createRefreshToken(String userEmail) {
        // Optional: replace existing token per user or issue a new one
        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setToken(UUID.randomUUID().toString());
        refreshToken.setUserEmail(userEmail);
        refreshToken.setCreatedAt(Instant.now());
        return refreshTokenRepository.save(refreshToken);
    }

    public RefreshToken verifyAndGet(String token) {
        RefreshToken stored = refreshTokenRepository.findByToken(token)
                .orElseThrow(() -> new RuntimeException("Invalid or expired refresh token"));

        Instant expiresAt = stored.getCreatedAt().plusSeconds(refreshTokenExpirationSeconds);
        if (Instant.now().isAfter(expiresAt)) {
            refreshTokenRepository.deleteByToken(token);
            throw new RuntimeException("Refresh token has expired");
        }
        return stored;
    }

    public void revokeToken(String token) {
        refreshTokenRepository.deleteByToken(token);
    }

    public void revokeAllForUser(String userEmail) {
        refreshTokenRepository.deleteByUserEmail(userEmail);
    }
}
