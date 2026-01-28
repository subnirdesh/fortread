package com.fortread.backend.books.library.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LibraryStatsResponse {
    private long totalBooks;
    private long wantToRead;
    private long currentlyReading;
    private long completed;
    private long onHold;
    private long dnf;
    private long totalPagesRead;
}

