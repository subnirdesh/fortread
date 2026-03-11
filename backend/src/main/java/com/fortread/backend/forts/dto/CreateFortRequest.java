package com.fortread.backend.forts.dto;

import com.fortread.backend.domain.fort.enums.FortType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateFortRequest {

    @NotBlank(message = "Fort name is required")
    @Size(min = 3, max = 30, message = "Name must be between 3 and 30 characters")
    @Pattern(regexp = "^[a-z0-9-]+$", message = "Name can only contain lowercase letters, numbers, and hyphens")
    private String name; // Will be prefixed with "fort-"

    @NotBlank(message = "Display name is required")
    @Size(min = 3, max = 100, message = "Display name must be between 3 and 100 characters")
    private String displayName;

    @NotBlank(message = "Description is required")
    @Size(min = 10, max = 500, message = "Description must be between 10 and 500 characters")
    private String description;

    private FortType fortType = FortType.GENERAL;

    // Optional: for book-specific forts
    private String googleBooksId;

    private Boolean isPrivate = false;
}
