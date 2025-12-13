package com.fortread.backend.common.dto;

import java.util.Map;
import java.util.Objects;

/**
 * ValidationErrorResponse - For validation failures
 * Used when @Valid fails on request body
 */

public record ValidationError(
       String field,
       String message,
       Object rejectedValue
)
{}
