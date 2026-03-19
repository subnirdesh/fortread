package com.fortread.backend.books.recommendation.dto;

import lombok.Builder;
import lombok.Data;
import java.util.List;

@Data
@Builder
public class DiscoverResponse {
    private BookShelfDto aiShelf;
    private List<BookShelfDto> staticShelves;
}
