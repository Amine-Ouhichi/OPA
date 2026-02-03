package com.demo.opa.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Response object from OPA authorization decisions
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OpaResponse {
    private Boolean result;
}
