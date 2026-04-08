package com.fortread.backend.books.recommendation.service;



import com.fortread.backend.books.recommendation.dto.ChatHistoryItemDto;
import com.fortread.backend.books.recommendation.dto.ChatHistoryResultDto;
import com.fortread.backend.books.recommendation.dto.BookShelfDto;
import com.fortread.backend.books.recommendation.dto.MlRecommendResponse;
import com.fortread.backend.domain.book.entity.UserDiscoverChat;
import com.fortread.backend.domain.book.repository.UserDiscoverChatRepository;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class DiscoverHistoryServiceImpl implements DiscoverHistoryService {

    private final UserDiscoverChatRepository chatRepo;
    private final UserRepository             userRepo;
    private final BookCacheService           bookCacheService;
    private final MlRecommendationService    mlRecommendationService;
    private final RecommendationService      recommendationService;

    private static final int  MAX_HISTORY       = 50;  // max chats stored per user
    private static final int  HISTORY_PAGE_SIZE = 20;  // chats shown in sidebar
    private static final String MODEL_ML        = "FORTREAD_ML";
    private static final String MODEL_GEMINI    = "GEMINI";

    // ── Save a chat entry (called after every successful recommendation) ──────

    /**
     * Records a user's query in their history.
     * If the same promptKey already exists for this user, updates the timestamp
     * instead of creating a duplicate — so re-asking bumps it to top.
     */
    @Transactional
    @Override
    public void saveChat(String userEmail, String model, String query,
                         String promptKey, int booksCount) {
        try {
            User user = getUser(userEmail);

            // Check for existing entry with same promptKey
            Optional<UserDiscoverChat> existing =
                    chatRepo.findByUserIdAndPromptKey(user.getId(), promptKey);

            if (existing.isPresent()) {
                // Bump to top — update timestamp and books count
                UserDiscoverChat chat = existing.get();
                chat.setCreatedAt(LocalDateTime.now());
                chat.setBooksCount(booksCount);
                chatRepo.save(chat);
                log.debug("Chat history updated for user={}, key='{}'", userEmail, promptKey);
            } else {
                // New entry
                UserDiscoverChat chat = UserDiscoverChat.builder()
                        .user(user)
                        .model(model)
                        .query(query)
                        .promptKey(promptKey)
                        .booksCount(booksCount)
                        .createdAt(LocalDateTime.now())
                        .build();
                chatRepo.save(chat);
                log.debug("Chat history saved for user={}, key='{}'", userEmail, promptKey);

                // Enforce max history limit — delete oldest if over limit
                long count = chatRepo.countByUserId(user.getId());
                if (count > MAX_HISTORY) {
                    pruneOldestChats(user.getId(), (int)(count - MAX_HISTORY));
                }
            }
        } catch (Exception e) {
            // Non-fatal — never let history saving break the main response
            log.error("Failed to save chat history for {}: {}", userEmail, e.getMessage());
        }
    }

    // ── Get history list (sidebar) ────────────────────────────────────────────

    /**
     * Returns the user's recent chat history — lightweight list for sidebar.
     * No book data, just query + model + timestamp.
     */
    @Override
    public List<ChatHistoryItemDto> getHistory(String userEmail) {
        User user = getUser(userEmail);
        return chatRepo.findByUserIdOrderByCreatedAtDesc(
                        user.getId(), PageRequest.of(0, HISTORY_PAGE_SIZE))
                .stream()
                .map(this::toHistoryItemDto)
                .toList();
    }

    // ── Load a past chat result (zero API calls if cached) ────────────────────

    /**
     * Loads the full result for a past chat.
     *
     * Flow:
     *   1. Verify chat belongs to this user
     *   2. Try bookCacheService.getDiscoverResult(promptKey) — DB cache lookup
     *      HIT  → reconstruct shelf from cache, return immediately (ZERO API calls)
     *      MISS → cache expired — re-run the original query live (rare)
     *   3. Return ChatHistoryResultDto with shelf + cacheHit flag
     */
    @Override
    public ChatHistoryResultDto loadChat(String userEmail, Long chatId) {
        User user = getUser(userEmail);

        UserDiscoverChat chat = chatRepo.findByIdAndUserId(chatId, user.getId())
                .orElseThrow(() -> new RuntimeException("Chat not found or access denied"));

        // ── Try cache first ──────────────────────────────────────────────────
        boolean isMl = MODEL_ML.equals(chat.getModel());

        if (isMl) {
            // ML model — cache returns BookShelfDto, convert to MlRecommendResponse
            Optional<BookShelfDto> cached = bookCacheService.getDiscoverResult(chat.getPromptKey());
            if (cached.isPresent()) {
                log.info("History cache HIT: chatId={}, key='{}'", chatId, chat.getPromptKey());
                MlRecommendResponse shelf = convertShelfToMlResponse(cached.get());
                return buildResult(chat, shelf, true);
            }

            // Cache miss — re-run query (covers + explanations regenerated)
            log.info("History cache MISS for chatId={} — re-running ML query", chatId);
            MlRecommendResponse shelf = mlRecommendationService.recommend(chat.getQuery(), 8);
            return buildResult(chat, shelf, false);

        } else {
            // Gemini model — cache returns BookShelfDto directly
            Optional<BookShelfDto> cached = bookCacheService.getDiscoverResult(chat.getPromptKey());
            if (cached.isPresent()) {
                log.info("History cache HIT: chatId={}, key='{}'", chatId, chat.getPromptKey());
                return buildResult(chat, cached.get(), true);
            }

            // Cache miss — re-run through Gemini
            log.info("History cache MISS for chatId={} — re-running Gemini query", chatId);
            var discoverResponse = recommendationService.discover(chat.getQuery());
            return buildResult(chat, discoverResponse.getAiShelf(), false);
        }
    }

    // ── Delete history ────────────────────────────────────────────────────────
    @Transactional
    @Override
    public void deleteChat(String userEmail, Long chatId) {
        User user = getUser(userEmail);
        chatRepo.findByIdAndUserId(chatId, user.getId())
                .ifPresent(chatRepo::delete);
    }

    @Transactional
    @Override
    public void clearAllHistory(String userEmail) {
        User user = getUser(userEmail);
        chatRepo.deleteByUserId(user.getId());
        log.info("Cleared all discover history for user={}", userEmail);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private User getUser(String email) {
        return userRepo.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));
    }

    private ChatHistoryItemDto toHistoryItemDto(UserDiscoverChat chat) {
        return ChatHistoryItemDto.builder()
                .id(chat.getId())
                .model(chat.getModel())
                .query(chat.getQuery())
                .promptKey(chat.getPromptKey())
                .booksCount(chat.getBooksCount())
                .createdAt(chat.getCreatedAt())
                .build();
    }

    private ChatHistoryResultDto buildResult(UserDiscoverChat chat,
                                             Object shelf, boolean cacheHit) {
        return ChatHistoryResultDto.builder()
                .chatId(chat.getId())
                .model(chat.getModel())
                .query(chat.getQuery())
                .shelf(shelf)
                .cacheHit(cacheHit)
                .createdAt(chat.getCreatedAt())
                .build();
    }

    /**
     * Converts BookShelfDto (from cache) back to MlRecommendResponse.
     * The shelf was stored via MlRecommendationServiceImpl.saveToCache()
     * so the books have the JSON envelope with score, explanation, coverImage.
     */
    private MlRecommendResponse convertShelfToMlResponse(BookShelfDto shelf) {
        // Delegate to MlRecommendationServiceImpl — but that method is private.
        // Re-run via the service which will hit cache immediately.
        // This is a single cache lookup — negligible cost.
        return mlRecommendationService.recommend(shelf.getTitle()
                .replace("Picks for: \"", "").replace("\"", ""), 8);
    }

    private void pruneOldestChats(Long userId, int count) {
        // Get oldest chats and delete them
        List<UserDiscoverChat> oldest = chatRepo
                .findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(0, MAX_HISTORY + count))
                .stream()
                .skip(MAX_HISTORY)
                .toList();
        chatRepo.deleteAll(oldest);
    }
}
