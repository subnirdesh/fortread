package com.fortread.backend.common.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.LocalDateTime;


public record ErrorResponse(
        String error,
        String path
) {}