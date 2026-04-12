package com.fortread.backend.books.recommendation.service;



import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fortread.backend.books.recommendation.dto.BookShelfDto;
import com.fortread.backend.books.search.dto.BookDetailResponse;
import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import com.fortread.backend.domain.book.entity.CachedBook;
import com.fortread.backend.domain.book.entity.CachedDiscoverResult;
import com.fortread.backend.domain.book.entity.CachedShelf;
import com.fortread.backend.domain.book.repository.CachedBookRepository;
import com.fortread.backend.domain.book.repository.CachedDiscoverResultRepository;
import com.fortread.backend.domain.book.repository.CachedShelfRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Central DB cache service for all book-related data.
 *
 * TTLs:
 *  - Shelves         : 6  hours
 *  - Book details    : 24 hours
 *  - Discover results: 24  hour
 *
 * Pattern for every method pair:
 *  getXxx()  → returns Optional.empty() if not found or expired
 *  saveXxx() → upserts (insert or update) the cache entry
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BookCacheService {

    private static final int SHELF_TTL_HOURS    = 6;
    private static final int BOOK_TTL_HOURS     = 24;
    private static final int DISCOVER_TTL_HOURS = 24;

    private final CachedShelfRepository shelfRepo;
    private final CachedBookRepository bookRepo;
    private final CachedDiscoverResultRepository discoverRepo;
    private final ObjectMapper                   objectMapper;

    // ── Shelf cache ───────────────────────────────────────────────────────────

    /**
     * Returns a fresh cached shelf, or empty if not found / expired.
     */
    public Optional<BookShelfDto> getShelf(String shelfType) {
        return shelfRepo.findByShelfType(shelfType)
                .filter(s -> !s.isExpired())
                .map(this::deserialiseShelf);
    }

    /**
     * Returns all fresh shelves that are currently in the DB.
     * Only returns shelves that are still within their TTL.
     */
    public List<BookShelfDto> getAllFreshShelves() {
        return shelfRepo.findAllFresh(LocalDateTime.now())
                .stream()
                .map(this::deserialiseShelf)
                .toList();
    }

    /**
     * Upserts a shelf into the cache.
     * If a shelf with this shelfType already exists, it is updated.
     */
    @Transactional
    public void saveShelf(BookShelfDto shelf) {
        try {
            String json = objectMapper.writeValueAsString(shelf.getBooks());
            LocalDateTime now = LocalDateTime.now();

            CachedShelf entity = shelfRepo.findByShelfType(shelf.getShelfType())
                    .orElse(CachedShelf.builder().shelfType(shelf.getShelfType()).build());

            entity.setTitle(shelf.getTitle());
            entity.setSubtitle(shelf.getSubtitle());
            entity.setMatchTag(shelf.getMatchTag());
            entity.setBooksJson(json);
            entity.setCachedAt(now);
            entity.setExpiresAt(now.plusHours(SHELF_TTL_HOURS));

            shelfRepo.save(entity);
            log.debug("Shelf cached: type='{}', books={}", shelf.getShelfType(),
                    shelf.getBooks() != null ? shelf.getBooks().size() : 0);

        } catch (Exception e) {
            log.error("Failed to cache shelf '{}': {}", shelf.getShelfType(), e.getMessage());
        }
    }

    // ── Book detail cache ─────────────────────────────────────────────────────

    /**
     * Returns a fresh cached book detail, or empty if not found / expired.
     */
    public Optional<BookDetailResponse> getBookDetail(String googleBooksId) {
        return bookRepo.findById(googleBooksId)
                .filter(b -> !b.isExpired())
                .map(this::deserialiseBook);
    }

    /**
     * Upserts a book detail into the cache.
     */
    @Transactional
    public void saveBookDetail(String googleBooksId, BookDetailResponse book) {
        try {
            String json = objectMapper.writeValueAsString(book);
            LocalDateTime now = LocalDateTime.now();

            String author = (book.getAuthors() != null && !book.getAuthors().isEmpty())
                    ? book.getAuthors().get(0) : null;

            CachedBook entity = CachedBook.builder()
                    .googleBooksId(googleBooksId)
                    .title(book.getTitle())
                    .author(author)
                    .bookJson(json)
                    .cachedAt(now)
                    .expiresAt(now.plusHours(BOOK_TTL_HOURS))
                    .build();

            bookRepo.save(entity);
            log.debug("Book detail cached: id='{}'", googleBooksId);

        } catch (Exception e) {
            log.error("Failed to cache book '{}': {}", googleBooksId, e.getMessage());
        }
    }

    // ── Discover result cache ─────────────────────────────────────────────────

    /**
     * Returns a fresh cached discover result for the given prompt key,
     * or empty if not found / expired.
     */
    public Optional<BookShelfDto> getDiscoverResult(String promptKey) {
        return discoverRepo.findByPromptKey(promptKey)
                .filter(d -> !d.isExpired())
                .map(this::deserialiseDiscoverResult);
    }

    /**
     * Upserts a discover result into the cache.
     */
    @Transactional
    public void saveDiscoverResult(String promptKey, String originalPrompt, BookShelfDto shelf) {
        try {
            String json = objectMapper.writeValueAsString(shelf.getBooks());
            LocalDateTime now = LocalDateTime.now();

            CachedDiscoverResult entity = discoverRepo.findByPromptKey(promptKey)
                    .orElse(CachedDiscoverResult.builder().promptKey(promptKey).build());

            entity.setOriginalPrompt(originalPrompt);
            entity.setShelfTitle(shelf.getTitle());
            entity.setShelfSubtitle(shelf.getSubtitle());
            entity.setMatchTag(shelf.getMatchTag());
            entity.setBooksJson(json);
            entity.setCachedAt(now);
            entity.setExpiresAt(now.plusHours(DISCOVER_TTL_HOURS));

            discoverRepo.save(entity);
            log.debug("Discover result cached: key='{}'", promptKey);

        } catch (Exception e) {
            log.error("Failed to cache discover result '{}': {}", promptKey, e.getMessage());
        }
    }

    // ── Cleanup ───────────────────────────────────────────────────────────────

    /**
     * Deletes all expired entries across all cache tables.
     * Called by the scheduled cleanup job.
     */
    @Transactional
    public void deleteAllExpired() {
        LocalDateTime now = LocalDateTime.now();
        shelfRepo.deleteExpired(now);
        bookRepo.deleteExpired(now);
        discoverRepo.deleteExpired(now);
        log.info("Expired cache entries cleaned up");
    }

    @Transactional
    public void saveDiscoverResultWithTtl(String promptKey, String originalPrompt,
                                          BookShelfDto shelf, int ttlHours) {
        try {
            String json = objectMapper.writeValueAsString(shelf.getBooks());
            LocalDateTime now = LocalDateTime.now();

            CachedDiscoverResult entity = discoverRepo.findByPromptKey(promptKey)
                    .orElse(CachedDiscoverResult.builder().promptKey(promptKey).build());

            entity.setOriginalPrompt(originalPrompt);
            entity.setShelfTitle(shelf.getTitle());
            entity.setShelfSubtitle(shelf.getSubtitle());
            entity.setMatchTag(shelf.getMatchTag());
            entity.setBooksJson(json);
            entity.setCachedAt(now);
            entity.setExpiresAt(now.plusHours(ttlHours));

            discoverRepo.save(entity);
            log.debug("Discover result cached: key='{}', TTL={}h", promptKey, ttlHours);

        } catch (Exception e) {
            log.error("Failed to cache discover result '{}': {}", promptKey, e.getMessage());
        }
    }


    // ── Private deserialisation helpers ───────────────────────────────────────

    private BookShelfDto deserialiseShelf(CachedShelf entity) {
        try {
            List<BookSearchItemResponse> books = objectMapper.readValue(
                    entity.getBooksJson(),
                    new TypeReference<List<BookSearchItemResponse>>() {}
            );
            return BookShelfDto.builder()
                    .shelfType(entity.getShelfType())
                    .title(entity.getTitle())
                    .subtitle(entity.getSubtitle())
                    .matchTag(entity.getMatchTag())
                    .books(books)
                    .build();
        } catch (Exception e) {
            log.error("Failed to deserialise shelf '{}': {}", entity.getShelfType(), e.getMessage());
            return null;
        }
    }

    private BookDetailResponse deserialiseBook(CachedBook entity) {
        try {
            return objectMapper.readValue(entity.getBookJson(), BookDetailResponse.class);
        } catch (Exception e) {
            log.error("Failed to deserialise book '{}': {}", entity.getGoogleBooksId(), e.getMessage());
            return null;
        }
    }

    private BookShelfDto deserialiseDiscoverResult(CachedDiscoverResult entity) {
        try {
            List<BookSearchItemResponse> books = objectMapper.readValue(
                    entity.getBooksJson(),
                    new TypeReference<List<BookSearchItemResponse>>() {}
            );
            return BookShelfDto.builder()
                    .shelfType("AI_CURATED")
                    .title(entity.getShelfTitle())
                    .subtitle(entity.getShelfSubtitle())
                    .matchTag(entity.getMatchTag())
                    .books(books)
                    .build();
        } catch (Exception e) {
            log.error("Failed to deserialise discover result '{}': {}", entity.getPromptKey(), e.getMessage());
            return null;
        }
    }
}
