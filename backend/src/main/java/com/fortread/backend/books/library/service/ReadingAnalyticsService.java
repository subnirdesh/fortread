package com.fortread.backend.books.library.service;

import com.fortread.backend.books.library.dto.ReadingAnalyticsDto;

public interface ReadingAnalyticsService {

    ReadingAnalyticsDto getAnalytics(String email);
}
