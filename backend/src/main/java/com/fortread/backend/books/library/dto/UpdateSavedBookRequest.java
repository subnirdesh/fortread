package com.fortread.backend.books.library.dto;

import com.fortread.backend.domain.book.enums.ReadingStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateSavedBookRequest {

    private ReadingStatus readingStatus;

    @Size(max = 2000, message = "Notes cannot exceed 2000 characters")
    private String notes;

    @Min(value = 0, message = "Current page cannot be negative")
    private Integer currentPage;

    @Min(value = 1, message = "Rating must be between 1 and 5")
    @Max(value = 5, message = "Rating must be between 1 and 5")
    private Integer rating;


}
