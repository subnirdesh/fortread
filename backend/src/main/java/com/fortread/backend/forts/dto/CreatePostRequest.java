package com.fortread.backend.forts.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreatePostRequest {

    @NotBlank(message = "Title is required")
    @Size(min = 3, max = 300, message = "Title must be between 3 and 300 characters")
    private String title;

    @NotBlank(message = "Content is required")
    @Size(min = 1, max = 40000, message = "Content cannot exceed 40000 characters")
    private String content;

    // Optional: reference a book
    private String googleBooksId;

    // Phase 2: anonymous posting
    private Boolean isAnonymous = false;
}

