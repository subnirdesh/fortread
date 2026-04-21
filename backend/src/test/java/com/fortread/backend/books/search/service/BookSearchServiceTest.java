package com.fortread.backend.books.search.service;



import com.fortread.backend.books.recommendation.service.BookCacheService;
import com.fortread.backend.books.search.dto.BookDetailResponse;
import com.fortread.backend.books.search.dto.BookSearchItemResponse;
import com.fortread.backend.books.search.dto.BookSearchRequest;
import com.fortread.backend.common.pagination.PageRequest;
import com.fortread.backend.integration.googlebooks.client.GoogleBooksClient;
import com.fortread.backend.integration.googlebooks.dto.GoogleBookItem;
import com.fortread.backend.integration.googlebooks.dto.GoogleBooksApiResponse;
import com.fortread.backend.integration.googlebooks.dto.GoogleVolumeInfo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookSearchServiceTest {

    @Mock private GoogleBooksClient googleBooksClient;
    @Mock private BookCacheService  bookCacheService;

    @InjectMocks
    private BookSearchServiceImpl bookSearchService;

    private static final String USER_EMAIL   = "user@example.com";
    private static final String GOOGLE_ID    = "abc123";

    // ── shared fixture builders ───────────────────────────────────────────────

    private PageRequest pageRequest(int page, int size) {
        return PageRequest.builder().page(page).size(size).build();
    }

    private GoogleVolumeInfo.ImageLinks imageLinks(String thumbnail, String small) {
        return GoogleVolumeInfo.ImageLinks.builder()
                .thumbnail(thumbnail)
                .smallThumbnail(small)
                .build();
    }

    private GoogleVolumeInfo volumeInfo(String title, String description,
                                        String publishedDate,
                                        GoogleVolumeInfo.ImageLinks images) {
        return new GoogleVolumeInfo(
                title,
                List.of("Author One"),
                "Publisher",
                publishedDate,
                description,
                List.of("Fiction"),
                300,
                images,
                List.of(
                        new GoogleVolumeInfo.IndustryIdentifier(
                                "ISBN_13",
                                "978-0000000000"
                        )
                )
        );
    }

    private GoogleBookItem bookItem(String id, GoogleVolumeInfo info) {
        return GoogleBookItem.builder().id(id).volumeInfo(info).build();
    }

    private GoogleBooksApiResponse apiResponse(int total, List<GoogleBookItem> items) {
        return GoogleBooksApiResponse.builder()
                .totalItems(total)
                .items(items)
                .build();
    }

    private BookSearchRequest searchRequest(String query) {
        BookSearchRequest req = new BookSearchRequest();
        req.setQuery(query);
        return req;
    }

    // =========================================================================
    // searchBooks
    // =========================================================================
    @Nested
    @DisplayName("searchBooks")
    class SearchBooks {

        @Test
        @DisplayName("returns empty page when Google API returns null response")
        void nullApiResponse() {
            when(googleBooksClient.searchBooks(any(), anyInt(), anyInt())).thenReturn(null);

            Page<BookSearchItemResponse> result =
                    bookSearchService.searchBooks(searchRequest("java"), pageRequest(0, 10), USER_EMAIL);

            assertThat(result.getContent()).isEmpty();
            assertThat(result.getTotalElements()).isZero();
        }

        @Test
        @DisplayName("returns empty page when Google API returns response with null items")
        void nullItemsInApiResponse() {
            GoogleBooksApiResponse response = GoogleBooksApiResponse.builder()
                    .totalItems(5).items(null).build();
            when(googleBooksClient.searchBooks(any(), anyInt(), anyInt())).thenReturn(response);

            Page<BookSearchItemResponse> result =
                    bookSearchService.searchBooks(searchRequest("java"), pageRequest(0, 10), USER_EMAIL);

            assertThat(result.getContent()).isEmpty();
            assertThat(result.getTotalElements()).isZero();
        }

        @Test
        @DisplayName("maps Google API items to BookSearchItemResponse correctly")
        void mapsItemsCorrectly() {
            GoogleVolumeInfo info = volumeInfo("Clean Code", "A great book", "2008-08-01",
                    imageLinks("https://img/thumb.jpg", null));
            GoogleBookItem item = bookItem(GOOGLE_ID, info);
            when(googleBooksClient.searchBooks(any(), anyInt(), anyInt()))
                    .thenReturn(apiResponse(1, List.of(item)));

            Page<BookSearchItemResponse> result =
                    bookSearchService.searchBooks(searchRequest("clean code"), pageRequest(0, 10), USER_EMAIL);

            assertThat(result.getContent()).hasSize(1);
            BookSearchItemResponse dto = result.getContent().get(0);
            assertThat(dto.getGoogleBooksId()).isEqualTo(GOOGLE_ID);
            assertThat(dto.getTitle()).isEqualTo("Clean Code");
            assertThat(dto.getAuthors()).containsExactly("Author One");
            assertThat(dto.getPublisher()).isEqualTo("Publisher");
            assertThat(dto.getPublishedDate()).isEqualTo("2008-08-01");
            assertThat(dto.getCoverImage()).isEqualTo("https://img/thumb.jpg");
            assertThat(dto.getPageCount()).isEqualTo(300);
            assertThat(dto.getCategories()).containsExactly("Fiction");
            assertThat(dto.isSaved()).isFalse();
        }

        @Test
        @DisplayName("caps totalItems at 1000 even when Google returns more")
        void capsTotalItemsAt1000() {
            GoogleVolumeInfo info = volumeInfo("Book", null, null, null);
            when(googleBooksClient.searchBooks(any(), anyInt(), anyInt()))
                    .thenReturn(apiResponse(5000, List.of(bookItem(GOOGLE_ID, info))));

            Page<BookSearchItemResponse> result =
                    bookSearchService.searchBooks(searchRequest("book"), pageRequest(0, 10), USER_EMAIL);

            assertThat(result.getTotalElements()).isEqualTo(1000);
        }

        @Test
        @DisplayName("preserves totalItems when below 1000")
        void preservesTotalItemsBelow1000() {
            GoogleVolumeInfo info = volumeInfo("Book", null, null, null);
            when(googleBooksClient.searchBooks(any(), anyInt(), anyInt()))
                    .thenReturn(apiResponse(42, List.of(bookItem(GOOGLE_ID, info))));

            Page<BookSearchItemResponse> result =
                    bookSearchService.searchBooks(searchRequest("book"), pageRequest(0, 10), USER_EMAIL);

            assertThat(result.getTotalElements()).isEqualTo(42);
        }

        @Test
        @DisplayName("sorts results by oldest publishedDate when SortOrder is OLDEST")
        void sortsOldestFirst() {
            GoogleVolumeInfo newer = volumeInfo("Newer Book", null, "2020-01-01", null);
            GoogleVolumeInfo older = volumeInfo("Older Book", null, "2000-06-15", null);
            GoogleVolumeInfo mid   = volumeInfo("Mid Book",   null, "2010-03-10", null);

            BookSearchRequest req = searchRequest("books");
            req.setSortOrder(BookSearchRequest.SortOrder.OLDEST);

            when(googleBooksClient.searchBooks(any(), anyInt(), anyInt()))
                    .thenReturn(apiResponse(3, List.of(
                            bookItem("id1", newer),
                            bookItem("id2", older),
                            bookItem("id3", mid)
                    )));

            Page<BookSearchItemResponse> result =
                    bookSearchService.searchBooks(req, pageRequest(0, 10), USER_EMAIL);

            List<String> titles = result.getContent().stream()
                    .map(BookSearchItemResponse::getTitle).toList();
            assertThat(titles).containsExactly("Older Book", "Mid Book", "Newer Book");
        }

        @Test
        @DisplayName("null publishedDate is sorted last when SortOrder is OLDEST")
        void nullDateSortedLastForOldest() {
            GoogleVolumeInfo dated = volumeInfo("Dated",   null, "2015-01-01", null);
            GoogleVolumeInfo noDate = volumeInfo("No Date", null, null,         null);

            BookSearchRequest req = searchRequest("books");
            req.setSortOrder(BookSearchRequest.SortOrder.OLDEST);

            when(googleBooksClient.searchBooks(any(), anyInt(), anyInt()))
                    .thenReturn(apiResponse(2, List.of(
                            bookItem("id1", noDate),
                            bookItem("id2", dated)
                    )));

            Page<BookSearchItemResponse> result =
                    bookSearchService.searchBooks(req, pageRequest(0, 10), USER_EMAIL);

            List<String> titles = result.getContent().stream()
                    .map(BookSearchItemResponse::getTitle).toList();
            assertThat(titles).containsExactly("Dated", "No Date");
        }

        @Test
        @DisplayName("does not sort when SortOrder is not OLDEST")
        void doesNotSortForOtherSortOrders() {
            GoogleVolumeInfo newer = volumeInfo("Newer", null, "2020-01-01", null);
            GoogleVolumeInfo older = volumeInfo("Older", null, "2000-01-01", null);

            BookSearchRequest req = searchRequest("books");
            req.setSortOrder(BookSearchRequest.SortOrder.RELEVANCE);

            when(googleBooksClient.searchBooks(any(), anyInt(), anyInt()))
                    .thenReturn(apiResponse(2, List.of(
                            bookItem("id1", newer),
                            bookItem("id2", older)
                    )));

            Page<BookSearchItemResponse> result =
                    bookSearchService.searchBooks(req, pageRequest(0, 10), USER_EMAIL);

            // Order must be preserved as returned by the API
            List<String> titles = result.getContent().stream()
                    .map(BookSearchItemResponse::getTitle).toList();
            assertThat(titles).containsExactly("Newer", "Older");
        }

        @Test
        @DisplayName("passes correct page and size to Google client")
        void forwardsPageAndSizeToClient() {
            when(googleBooksClient.searchBooks(any(), eq(2), eq(5)))
                    .thenReturn(apiResponse(0, List.of()));

            bookSearchService.searchBooks(searchRequest("test"), pageRequest(2, 5), USER_EMAIL);

            verify(googleBooksClient).searchBooks(any(), eq(2), eq(5));
        }
    }

    // =========================================================================
    // searchBooks — description truncation
    // =========================================================================
    @Nested
    @DisplayName("searchBooks – description truncation")
    class DescriptionTruncation {

        private Page<BookSearchItemResponse> search(String description) {
            GoogleVolumeInfo info = volumeInfo("Book", description, null, null);
            when(googleBooksClient.searchBooks(any(), anyInt(), anyInt()))
                    .thenReturn(apiResponse(1, List.of(bookItem(GOOGLE_ID, info))));
            return bookSearchService.searchBooks(searchRequest("book"), pageRequest(0, 10), USER_EMAIL);
        }

        @Test
        @DisplayName("description under 200 chars is not truncated")
        void shortDescriptionUnchanged() {
            String desc = "A".repeat(199);
            BookSearchItemResponse dto = search(desc).getContent().get(0);
            assertThat(dto.getDescription()).isEqualTo(desc);
        }

        @Test
        @DisplayName("description exactly 200 chars is not truncated")
        void exactlyTwoHundredCharsUnchanged() {
            String desc = "B".repeat(200);
            BookSearchItemResponse dto = search(desc).getContent().get(0);
            assertThat(dto.getDescription()).isEqualTo(desc);
        }

        @Test
        @DisplayName("description over 200 chars is truncated to 197 + '...'")
        void longDescriptionTruncated() {
            String desc = "C".repeat(300);
            BookSearchItemResponse dto = search(desc).getContent().get(0);
            assertThat(dto.getDescription()).hasSize(200);
            assertThat(dto.getDescription()).endsWith("...");
        }

        @Test
        @DisplayName("null description is preserved as null")
        void nullDescriptionPreserved() {
            BookSearchItemResponse dto = search(null).getContent().get(0);
            assertThat(dto.getDescription()).isNull();
        }
    }

    // =========================================================================
    // searchBooks — cover image selection
    // =========================================================================
    @Nested
    @DisplayName("searchBooks – cover image selection")
    class CoverImageSelection {

        private BookSearchItemResponse searchSingle(GoogleVolumeInfo.ImageLinks links) {
            GoogleVolumeInfo info = volumeInfo("Book", null, null, links);
            when(googleBooksClient.searchBooks(any(), anyInt(), anyInt()))
                    .thenReturn(apiResponse(1, List.of(bookItem(GOOGLE_ID, info))));
            return bookSearchService.searchBooks(searchRequest("book"), pageRequest(0, 10), USER_EMAIL)
                    .getContent().get(0);
        }

        @Test
        @DisplayName("uses thumbnail when available")
        void usesThumbnail() {
            BookSearchItemResponse dto = searchSingle(imageLinks("https://thumb.jpg", "https://small.jpg"));
            assertThat(dto.getCoverImage()).isEqualTo("https://thumb.jpg");
        }

        @Test
        @DisplayName("falls back to smallThumbnail when thumbnail is null")
        void fallsBackToSmallThumbnail() {
            BookSearchItemResponse dto = searchSingle(imageLinks(null, "https://small.jpg"));
            assertThat(dto.getCoverImage()).isEqualTo("https://small.jpg");
        }

        @Test
        @DisplayName("returns null when imageLinks is null")
        void nullImageLinks() {
            BookSearchItemResponse dto = searchSingle(null);
            assertThat(dto.getCoverImage()).isNull();
        }

        @Test
        @DisplayName("returns null when both thumbnail and smallThumbnail are null")
        void bothImagesNull() {
            BookSearchItemResponse dto = searchSingle(imageLinks(null, null));
            assertThat(dto.getCoverImage()).isNull();
        }
    }

    // =========================================================================
    // getBookDetails — cache hit
    // =========================================================================
    @Nested
    @DisplayName("getBookDetails – cache hit")
    class GetBookDetailsCacheHit {

        @Test
        @DisplayName("returns cached detail and does not call Google client")
        void returnsCachedDetail() {
            BookDetailResponse cached = BookDetailResponse.builder()
                    .googleBooksId(GOOGLE_ID).title("Cached Book").build();
            when(bookCacheService.getBookDetail(GOOGLE_ID)).thenReturn(Optional.of(cached));

            BookDetailResponse result = bookSearchService.getBookDetails(GOOGLE_ID, USER_EMAIL);

            assertThat(result.getTitle()).isEqualTo("Cached Book");
            verifyNoInteractions(googleBooksClient);
            verify(bookCacheService, never()).saveBookDetail(any(), any());
        }
    }

    // =========================================================================
    // getBookDetails — cache miss
    // =========================================================================
    @Nested
    @DisplayName("getBookDetails – cache miss")
    class GetBookDetailsCacheMiss {

        private GoogleBookItem detailItem() {
            GoogleVolumeInfo info = volumeInfo("Fetched Book", "Full description",
                    "2021-05-10", imageLinks("https://img/thumb.jpg", null));
            return bookItem(GOOGLE_ID, info);
        }

        @BeforeEach
        void stubCacheMiss() {
            when(bookCacheService.getBookDetail(GOOGLE_ID)).thenReturn(Optional.empty());
        }

        @Test
        @DisplayName("fetches from Google Books on cache miss")
        void fetchesFromGoogleOnMiss() {
            when(googleBooksClient.getBookById(GOOGLE_ID)).thenReturn(detailItem());

            BookDetailResponse result = bookSearchService.getBookDetails(GOOGLE_ID, USER_EMAIL);

            assertThat(result.getGoogleBooksId()).isEqualTo(GOOGLE_ID);
            assertThat(result.getTitle()).isEqualTo("Fetched Book");
            verify(googleBooksClient).getBookById(GOOGLE_ID);
        }

        @Test
        @DisplayName("persists fetched detail to cache")
        void persistsToCache() {
            when(googleBooksClient.getBookById(GOOGLE_ID)).thenReturn(detailItem());

            bookSearchService.getBookDetails(GOOGLE_ID, USER_EMAIL);

            verify(bookCacheService).saveBookDetail(eq(GOOGLE_ID), any(BookDetailResponse.class));
        }

        @Test
        @DisplayName("maps all fields correctly from Google API to BookDetailResponse")
        void mapsDetailFieldsCorrectly() {
            when(googleBooksClient.getBookById(GOOGLE_ID)).thenReturn(detailItem());

            BookDetailResponse result = bookSearchService.getBookDetails(GOOGLE_ID, USER_EMAIL);

            assertThat(result.getTitle()).isEqualTo("Fetched Book");
            assertThat(result.getAuthors()).containsExactly("Author One");
            assertThat(result.getPublisher()).isEqualTo("Publisher");
            assertThat(result.getPublishedDate()).isEqualTo("2021-05-10");
            assertThat(result.getDescription()).isEqualTo("Full description"); // NOT truncated
            assertThat(result.getCoverImage()).isEqualTo("https://img/thumb.jpg");
            assertThat(result.getIsbn()).isEqualTo("978-0000000000");
            assertThat(result.getPageCount()).isEqualTo(300);
            assertThat(result.getCategories()).containsExactly("Fiction");
            assertThat(result.isSaved()).isFalse();
        }

        @Test
        @DisplayName("detail description is NOT truncated (unlike search items)")
        void detailDescriptionNotTruncated() {
            String longDesc = "D".repeat(500);
            GoogleVolumeInfo info = volumeInfo("Book", longDesc, null, null);
            when(googleBooksClient.getBookById(GOOGLE_ID)).thenReturn(bookItem(GOOGLE_ID, info));

            BookDetailResponse result = bookSearchService.getBookDetails(GOOGLE_ID, USER_EMAIL);

            assertThat(result.getDescription()).isEqualTo(longDesc);
            assertThat(result.getDescription()).doesNotEndWith("...");
        }

        @Test
        @DisplayName("still returns result even when cache save throws an exception")
        void cacheFailureDoesNotThrow() {
            when(googleBooksClient.getBookById(GOOGLE_ID)).thenReturn(detailItem());
            doThrow(new RuntimeException("DB down"))
                    .when(bookCacheService).saveBookDetail(any(), any());

            assertThatCode(() -> bookSearchService.getBookDetails(GOOGLE_ID, USER_EMAIL))
                    .doesNotThrowAnyException();

            BookDetailResponse result = bookSearchService.getBookDetails(GOOGLE_ID, USER_EMAIL);
            assertThat(result.getTitle()).isEqualTo("Fetched Book");
        }
    }
}
