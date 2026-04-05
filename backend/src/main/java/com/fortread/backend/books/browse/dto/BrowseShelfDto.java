package com.fortread.backend.books.browse.dto;


import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Represents one curated shelf for the Browse/Library page.
 * Distinct from BookShelfDto (used by the AI recommendation system).
 *
 * shelfType values:
 *   NYT_BESTSELLERS  — NYT hardcover fiction list
 *   TRENDING         — Google Books trending
 *   QUICK_READS      — Short books, high ratings
 *   ACCLAIMED        — Award winners, critically reviewed
 *   MIND_EXPANDING   — Popular non-fiction, science, philosophy
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BrowseShelfDto {

    private String shelfType;
    private String title;
    private String subtitle;
    private String matchTag;
    private List<BookSearchItemResponse> books;
}
