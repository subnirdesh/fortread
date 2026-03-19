package com.fortread.backend.books.recommendation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class DiscoverRequest {

    @NotBlank(message = "Prompt cannot be blank")
    @Size(max = 500, message = "Prompt must be under 500 characters")
    private String prompt;
}