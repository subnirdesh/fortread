package com.fortread.backend.books.recommendation.service;



import com.fortread.backend.books.recommendation.config.RecommendationConfig;
import com.fortread.backend.books.recommendation.dto.*;
import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import com.fortread.backend.integration.googlebooks.client.GoogleBooksClient;
import com.fortread.backend.integration.googlebooks.dto.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.util.*;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
public class RecommendationServiceTest {

    @Mock private GeminiClient geminiClient;
    @Mock private GoogleBooksClient googleBooksClient;
    @Mock private BookFilterService bookFilterService;
    @Mock private RecommendationConfig config;
    @Mock private BookCacheService bookCacheService;
    @Mock private RecommendationStatsService statsService;

    @InjectMocks
    private RecommendationServiceImpl service;

    @BeforeEach
    void setup() {
        RecommendationConfig.Shelves shelves = new RecommendationConfig.Shelves();
        shelves.setBooksPerShelf(5);
        shelves.setFetchMultiplier(2);

        when(config.getShelves()).thenReturn(shelves);
    }

    // ─────────────────────────────────────────────
    // Test 1: Cache HIT
    // ─────────────────────────────────────────────
    @Test
    void discover_shouldReturnCachedResult_whenCacheHit() {

        BookShelfDto cachedShelf = BookShelfDto.builder()
                .title("Cached Shelf")
                .books(List.of(new BookSearchItemResponse()))
                .build();

        when(bookCacheService.getDiscoverResult(any()))
                .thenReturn(Optional.of(cachedShelf));

        DiscoverResponse response = service.discover("test prompt");

        assertNotNull(response);
        assertEquals("Cached Shelf", response.getAiShelf().getTitle());
        verify(geminiClient, never()).extractIntent(any());
    }

    // ─────────────────────────────────────────────
    // Test 2: Cache MISS → Full Flow
    // ─────────────────────────────────────────────
    @Test
    void discover_shouldCallGeminiAndGoogle_whenCacheMiss() {

        when(bookCacheService.getDiscoverResult(any()))
                .thenReturn(Optional.empty());

        GeminiIntentDto intent = new GeminiIntentDto();
        intent.setShelfTitle("AI Shelf");
        intent.setShelfSubtitle("Smart picks");
        intent.setMatchTag("AI");
        intent.setGoogleBooksQuery("subject:fiction grief healing");

        when(geminiClient.extractIntent(any())).thenReturn(intent);

        GoogleBookItem bookItem = mock(GoogleBookItem.class);
        GoogleVolumeInfo volumeInfo = new GoogleVolumeInfo();
        volumeInfo.setTitle("Test Book");
        when(bookItem.getVolumeInfo()).thenReturn(volumeInfo);
        when(bookItem.getId()).thenReturn("id1");

        GoogleBooksApiResponse apiResponse = new GoogleBooksApiResponse();
        apiResponse.setItems(List.of(bookItem));

        when(googleBooksClient.searchBooks(any(), anyInt(), anyInt()))
                .thenReturn(apiResponse);

        when(bookFilterService.filterAndDeduplicate(any(), anyInt()))
                .thenReturn(List.of(bookItem));

        DiscoverResponse response = service.discover("grief books");

        assertNotNull(response);
        assertEquals("AI Shelf", response.getAiShelf().getTitle());
        assertEquals(1, response.getAiShelf().getBooks().size());

        verify(geminiClient).extractIntent(any());
        verify(googleBooksClient).searchBooks(any(), anyInt(), anyInt());
        verify(bookCacheService).saveDiscoverResult(any(), any(), any());
    }

    // ─────────────────────────────────────────────
    // Test 3: Google returns NULL
    // ─────────────────────────────────────────────
    @Test
    void discover_shouldHandleEmptyGoogleResponse() {

        when(bookCacheService.getDiscoverResult(any()))
                .thenReturn(Optional.empty());

        GeminiIntentDto intent = new GeminiIntentDto();
        intent.setShelfTitle("Empty Shelf");
        intent.setGoogleBooksQuery("fiction");

        when(geminiClient.extractIntent(any())).thenReturn(intent);

        when(googleBooksClient.searchBooks(any(), anyInt(), anyInt()))
                .thenReturn(null);

        DiscoverResponse response = service.discover("anything");

        assertNotNull(response);
        assertTrue(response.getAiShelf().getBooks().isEmpty());
    }

    // ─────────────────────────────────────────────
    // Test 4: Prompt Normalization
    // ─────────────────────────────────────────────
    @Test
    void normalisePrompt_shouldCleanInput() {

        String result = service.normalisePrompt("  Hello!! WORLD@@  ");

        assertEquals("hello world", result);
    }

    // ─────────────────────────────────────────────
    // Test 5: Query Formatting Edge Case
    // ─────────────────────────────────────────────
    @Test
    void formatGoogleBooksQuery_shouldHandleOnlySubject() {
        String input = "subject:fiction";

        String result = service.formatGoogleBooksQuery(input);

        assertEquals("subject:fiction", result);
    }

    @Test
    void formatGoogleBooksQuery_shouldReturnSame_whenNoSubject() {
        String input = "grief healing books";

        String result = service.formatGoogleBooksQuery(input);

        assertEquals("grief healing books", result);
    }

    @Test
    void formatGoogleBooksQuery_shouldHandleExtraSpaces() {
        String input = "  subject:fiction   grief   healing  ";

        String result = service.formatGoogleBooksQuery(input);

        assertEquals(
                "grief healing subject:fiction",
                result.replaceAll("\\s+", " ")
        );
    }
}

