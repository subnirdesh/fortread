package com.fortread.backend.books.browse.dto;



import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Response from GET /api/browse/shelves.
 * Contains all curated shelves for the Library page sidebar/trending section.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BrowseResponse {
    private List<BrowseShelfDto> shelves;
}
