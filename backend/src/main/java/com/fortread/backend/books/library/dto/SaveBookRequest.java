package com.fortread.backend.books.library.dto;

import com.fortread.backend.domain.book.enums.ReadingStatus;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SaveBookRequest {

    private ReadingStatus initialStatus;

    @Size(max=2000,message="Notes cannot exceed more than 2000 characters")
    private String notes;

}
