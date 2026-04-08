package com.fortread.backend.books.recommendation.service;

import com.fortread.backend.books.recommendation.dto.ChatHistoryItemDto;
import com.fortread.backend.books.recommendation.dto.ChatHistoryResultDto;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface DiscoverHistoryService {
    @Transactional
    void saveChat(String userEmail, String model, String query,
                  String promptKey, int booksCount);

    List<ChatHistoryItemDto> getHistory(String userEmail);

    ChatHistoryResultDto loadChat(String userEmail, Long chatId);

    // ── Delete history ────────────────────────────────────────────────────────
    @Transactional
    void deleteChat(String userEmail, Long chatId);

    @Transactional
    void clearAllHistory(String userEmail);
}
