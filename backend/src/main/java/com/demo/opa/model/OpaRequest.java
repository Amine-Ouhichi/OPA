package com.demo.opa.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request object sent to OPA for authorization decisions
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OpaRequest {
    private OpaInput input;
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OpaInput {
        private UserInfo user;
        private String action;
        private ResourceInfo resource;
    }
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserInfo {
        private String username;
        private String role;
    }
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ResourceInfo {
        private String id;
        private String owner;
        private String classification;
    }
}
