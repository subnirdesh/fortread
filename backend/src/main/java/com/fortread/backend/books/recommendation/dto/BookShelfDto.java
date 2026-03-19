package com.fortread.backend.books.recommendation.dto;

import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import lombok.Builder;
import lombok.Data;
import java.util.List;

@Data
@Builder
public class BookShelfDto {
    private String title;
    private String subtitle;
    private String matchTag;
    private String shelfType;
    private List<BookSearchItemResponse> books;
}
