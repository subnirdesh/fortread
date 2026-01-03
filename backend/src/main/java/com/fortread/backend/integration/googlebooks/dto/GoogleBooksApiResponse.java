package com.fortread.backend.integration.googlebooks.dto;


import lombok.Data;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

/**
 * Root response from Google Books API
 */
@Data
public class GoogleBooksApiResponse {

    private String kind;
    private int totalItems;
    private List<GoogleBookItem> items;

}
