package com.fortread.backend.integration.googlebooks.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

/**
 * Represents a single book item from Google Books API
 */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class GoogleBookItem {

    private String id;
    private GoogleVolumeInfo volumeInfo;

}
