package com.fortread.backend.books.recommendation.service;


import com.fasterxml.jackson.databind.ObjectMapper;
import com.fortread.backend.books.recommendation.dto.*;
import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestTemplate;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MlRecommendationServiceTest {

    @Mock private RestTemplate restTemplate;
    @Mock private GeminiClient geminiClient;
    @Mock private BookCacheService bookCacheService;
    @Mock private RecommendationStatsService statsService;
    @Mock private ObjectMapper objectMapper;

    @InjectMocks
    private MlRecommendationServiceImpl service;

    // ─────────────────────────────────────────────
    // 1. Cache HIT test
    // ─────────────────────────────────────────────
    @Test
    void recommend_shouldReturnCachedResponse_whenCacheHit() {

        BookSearchItemResponse book = new BookSearchItemResponse();
        book.setTitle("Cached Book");

        BookShelfDto shelf = BookShelfDto.builder()
                .title("Cached Title")
                .subtitle("Cached Subtitle")
                .matchTag("ML")
                .books(List.of(book))
                .build();

        when(bookCacheService.getDiscoverResult(anyString()))
                .thenReturn(Optional.of(shelf));

        MlRecommendResponse response = service.recommend("test", 5);

        assertEquals("Cached Title", response.getShelfTitle());
        assertEquals(1, response.getBooks().size());

        verify(restTemplate, never()).exchange(
                anyString(),
                any(HttpMethod.class),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        );
    }

    // ─────────────────────────────────────────────
    // 2. Flask returns empty list
    // ─────────────────────────────────────────────
    @Test
    void recommend_shouldReturnEmptyResponse_whenFlaskReturnsEmpty() {

        when(bookCacheService.getDiscoverResult(anyString()))
                .thenReturn(Optional.empty());

        ResponseEntity<Map<String, Object>> flaskResponse =
                ResponseEntity.ok(Map.of("results", Collections.emptyList()));

        when(restTemplate.exchange(
                anyString(),
                any(),
                any(),
                ArgumentMatchers.<org.springframework.core.ParameterizedTypeReference<Map<String, Object>>>any()
        )).thenReturn(flaskResponse);

        MlRecommendResponse response = service.recommend("test query", 5);

        assertTrue(response.getBooks().isEmpty());
        assertEquals("ML Match", response.getMatchTag());
    }

    // ─────────────────────────────────────────────
    // 3. Full pipeline test (Flask + Gemini + cache)
    // ─────────────────────────────────────────────
    @Test
    void recommend_shouldReturnBooks_whenFlaskReturnsData() throws Exception {

        when(bookCacheService.getDiscoverResult(anyString()))
                .thenReturn(Optional.empty());

        // Flask response
        Map<String, Object> rawBook = new HashMap<>();
        rawBook.put("title", "Book A");
        rawBook.put("authors", "Author A");
        rawBook.put("description", "desc");
        rawBook.put("score", 0.9);

        Map<String, Object> flaskBody = Map.of(
                "results", List.of(rawBook)
        );

        ResponseEntity<Map<String, Object>> flaskResponse =
                ResponseEntity.ok(flaskBody);

        when(restTemplate.exchange(
                anyString(),
                any(),
                any(),
                ArgumentMatchers.<org.springframework.core.ParameterizedTypeReference<Map<String, Object>>>any()
        )).thenReturn(flaskResponse);

        // Gemini explanation
        when(geminiClient.generateExplanation(anyString(), anyString(), anyString()))
                .thenReturn("Nice book");

        // cache write success (void)
        doNothing().when(bookCacheService)
                .saveDiscoverResult(anyString(), anyString(), any());

        MlRecommendResponse response = service.recommend("test query", 5);

        assertFalse(response.getBooks().isEmpty());
        assertEquals("Picks for: \"test query\"", response.getShelfTitle());

        verify(geminiClient, atLeastOnce())
                .generateExplanation(anyString(), anyString(), anyString());

        verify(bookCacheService)
                .saveDiscoverResult(anyString(), anyString(), any());
    }

    // ─────────────────────────────────────────────
    // 4. Normalisation test (optional indirect)
    // ─────────────────────────────────────────────
    @Test
    void normalisePrompt_shouldRemoveSpecialChars() {

        String result = invokeNormalise("Hello!! World 123");

        assertEquals("helloworld123", result);
    }

    // reflection helper (since method is private)
    private String invokeNormalise(String input) {
        try {
            var method = MlRecommendationServiceImpl.class
                    .getDeclaredMethod("normalisePrompt", String.class);
            method.setAccessible(true);
            return (String) method.invoke(service, input);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}
