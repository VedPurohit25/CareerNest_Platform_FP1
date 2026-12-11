package com.careernestVRP.backend.security;

import com.careernestVRP.backend.model.User;
import com.careernestVRP.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    @Autowired
    private UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));

        String rawRole = (user.getRole() == null || user.getRole().isBlank())
                ? "JOB_SEEKER"
                : user.getRole().trim().toUpperCase(Locale.ROOT);

        String formattedRole = rawRole.startsWith("ROLE_") ? rawRole : "ROLE_" + rawRole;
        List<GrantedAuthority> authorities = List.of(new SimpleGrantedAuthority(formattedRole));

        return new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                user.getPassword(),
                authorities
        );
    }
}