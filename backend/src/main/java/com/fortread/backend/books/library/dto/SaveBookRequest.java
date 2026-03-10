package com.fortread.backend.books.library.dto;

import com.fortread.backend.domain.book.enums.ReadingStatus;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SaveBookRequest {

    private ReadingStatus initialStatus;

    @Size(max=2000,message="Notes cannot exceed more than 2000 characters")
    private String notes;

    //  Book data from frontend (to avoid API call)
    private BookDataDTO bookData;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class BookDataDTO {
        private String title;
        private List<String> authors;
        private String publisher;
        private String publishedDate;
        private String description;
        private String coverImage;
        private String isbn;
        private Integer pageCount;
        private List<String> categories;
    }

}
