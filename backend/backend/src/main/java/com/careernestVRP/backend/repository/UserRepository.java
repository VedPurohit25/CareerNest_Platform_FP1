package com.careernestVRP.backend.repository;

import com.careernestVRP.backend.model.User;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends MongoRepository<User, String> {

    // Custom query to find a user by their email address during login/signup
    Optional<User> findByEmail(String email);

    // Custom query to find a user by their full phone number during password reset
    Optional<User> findByPhone(String phone);

    // Check if an email is already registered
    Boolean existsByEmail(String email);
}