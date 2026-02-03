package com.demo.opa.service;

import com.demo.opa.model.User;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * In-memory user service for demo purposes.
 * In a real application, this would connect to a database.
 */
@Service
public class UserService {

    private final Map<String, User> users = new HashMap<>();

    @PostConstruct
    public void init() {
        // Initialize demo users matching OPA data
        users.put("admin", User.builder()
                .username("admin")
                .password("admin")
                .role("admin")
                .department("IT")
                .email("admin@demo.com")
                .build());

        users.put("editor", User.builder()
                .username("editor")
                .password("editor")
                .role("editor")
                .department("Content")
                .email("editor@demo.com")
                .build());

        users.put("viewer", User.builder()
                .username("viewer")
                .password("viewer")
                .role("viewer")
                .department("Sales")
                .email("viewer@demo.com")
                .build());
    }

    public Optional<User> findByUsername(String username) {
        return Optional.ofNullable(users.get(username));
    }

    public boolean validateCredentials(String username, String password) {
        return findByUsername(username)
                .map(user -> user.getPassword().equals(password))
                .orElse(false);
    }

    public Optional<User> authenticate(String username, String password) {
        if (validateCredentials(username, password)) {
            return findByUsername(username);
        }
        return Optional.empty();
    }
}
