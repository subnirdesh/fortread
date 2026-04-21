package com.fortread.backend.integration.googlebooks.dto;


import io.swagger.v3.oas.annotations.media.ArraySchema;
import lombok.*;

import java.util.List;

/**
 * Root response from Google Books API
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GoogleBooksApiResponse {

    private String kind;
    private int totalItems;
    private List<GoogleBookItem> items;

}
