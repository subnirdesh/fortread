package com.fortread.backend.forts.service;

import com.fortread.backend.forts.dto.FeedPostResponse;
import org.springframework.data.domain.Page;

import java.util.List;
import java.util.Map;

public interface FeedService {
    Page<FeedPostResponse> getFeed(String sort, int page, int size, String userEmail);

    List<Map<String, Object>> getSuggestedForts(String userEmail, int limit);
}
