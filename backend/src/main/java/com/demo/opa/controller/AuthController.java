package com.demo.opa.controller;

import com.demo.opa.model.LoginRequest;
import com.demo.opa.model.LoginResponse;
import com.demo.opa.model.User;
import com.demo.opa.service.UserService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Base64;

@Slf4j
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;

    public AuthController(UserService userService) {
        this.userService = userService;
    }

    /**
     * Login endpoint - validates credentials and returns user info
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@RequestBody LoginRequest request) {
        log.info("Login attempt for user: {}", request.getUsername());

        return userService.authenticate(request.getUsername(), request.getPassword())
                .map(user -> {
                    // Create a simple token (Base64 encoded credentials for demo)
                    String token = Base64.getEncoder().encodeToString(
                            (user.getUsername() + ":" + user.getPassword()).getBytes()
                    );

                    return ResponseEntity.ok(LoginResponse.builder()
                            .username(user.getUsername())
                            .role(user.getRole())
                            .token(token)
                            .message("Login successful")
                            .build());
                })
                .orElse(ResponseEntity.status(401).body(LoginResponse.builder()
                        .message("Invalid credentials")
                        .build()));
    }

    /**
     * Get current authenticated user info
     */
    @GetMapping("/me")
    public ResponseEntity<LoginResponse> getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        
        if (auth != null && auth.isAuthenticated()) {
            String username = auth.getName();
            return userService.findByUsername(username)
                    .map(user -> ResponseEntity.ok(LoginResponse.builder()
                            .username(user.getUsername())
                            .role(user.getRole())
                            .message("Authenticated")
                            .build()))
                    .orElse(ResponseEntity.status(404).body(LoginResponse.builder()
                            .message("User not found")
                            .build()));
        }

        return ResponseEntity.status(401).body(LoginResponse.builder()
                .message("Not authenticated")
                .build());
    }

    /**
     * Logout endpoint (for completeness - in stateless auth, just discard token)
     */
    @PostMapping("/logout")
    public ResponseEntity<LoginResponse> logout() {
        return ResponseEntity.ok(LoginResponse.builder()
                .message("Logged out successfully")
                .build());
    }
}
