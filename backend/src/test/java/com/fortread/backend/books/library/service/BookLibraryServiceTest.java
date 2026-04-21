package com.fortread.backend.books.library.service;



import com.fasterxml.jackson.databind.ObjectMapper;
import com.fortread.backend.books.library.dto.LibraryStatsResponse;
import com.fortread.backend.books.library.dto.SaveBookRequest;
import com.fortread.backend.books.library.dto.SavedBookResponse;
import com.fortread.backend.books.library.dto.UpdateSavedBookRequest;
import com.fortread.backend.common.exception.ApiException;
import com.fortread.backend.domain.book.entity.Book;
import com.fortread.backend.domain.book.entity.UserBook;
import com.fortread.backend.domain.book.enums.ReadingStatus;
import com.fortread.backend.domain.book.repository.BookRepository;
import com.fortread.backend.domain.book.repository.UserBookRepository;
import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.domain.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookLibraryServiceTest {

    @Mock private BookRepository     bookRepository;
    @Mock private UserBookRepository userBookRepository;
    @Mock private UserRepository     userRepository;
    @Mock private RestTemplate       restTemplate;

    // Use a real ObjectMapper — it has no side effects and is cheap to instantiate.
    private final ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private BookLibraryServiceImpl bookLibraryService;

    private static final String USER_EMAIL  = "user@example.com";
    private static final String GOOGLE_ID   = "gbooks123";
    private static final Long   USER_ID     = 1L;

    private User user;
    private Book book;

    @BeforeEach
    void setUp() {
        // Inject the real ObjectMapper since @InjectMocks won't pick it up automatically
        // when it's declared as a field (not @Mock). Re-create the service with it.
        bookLibraryService = new BookLibraryServiceImpl(
                bookRepository, userBookRepository, userRepository,
                restTemplate, objectMapper);

        user = User.builder().id(USER_ID).email(USER_EMAIL).userName("tester").build();

        book = Book.builder()
                .id(10L)
                .googleBooksId(GOOGLE_ID)
                .title("Clean Code")
                .authors("[\"Robert C. Martin\"]")
                .publisher("Prentice Hall")
                .publishedDate("2008-08-01")
                .description("A Handbook of Agile Software Craftsmanship")
                .coverImage("https://img/thumb.jpg")
                .isbn("978-0132350884")
                .pageCount(431)
                .categories("[\"Technology\"]")
                .build();
    }

    // ── shared helpers ────────────────────────────────────────────────────────

    private void stubUser() {
        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
    }

    private UserBook userBook(ReadingStatus status) {
        return UserBook.builder()
                .id(100L).user(user).book(book)
                .readingStatus(status)
                .notes("My notes")
                .currentPage(null)
                .rating(null)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
    }

    private SaveBookRequest saveRequest(ReadingStatus status) {
        SaveBookRequest req = new SaveBookRequest();
        req.setInitialStatus(status);
        req.setNotes("My notes");
        req.setBookData(null);
        return req;
    }

    // =========================================================================
    // saveBook
    // =========================================================================
    @Nested
    @DisplayName("saveBook")
    class SaveBook {

        @Test
        @DisplayName("saves book using DB-cached book and returns response")
        void savesBookFromDbCache() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(false);
            when(bookRepository.findByGoogleBooksId(GOOGLE_ID)).thenReturn(Optional.of(book));
            UserBook saved = userBook(ReadingStatus.WANT_TO_READ);
            when(userBookRepository.save(any())).thenReturn(saved);

            SavedBookResponse response = bookLibraryService.saveBook(GOOGLE_ID, USER_EMAIL, saveRequest(null));

            assertThat(response.getGoogleBooksId()).isEqualTo(GOOGLE_ID);
            assertThat(response.isSaved()).isTrue();
            assertThat(response.getReadingStatus()).isEqualTo(ReadingStatus.WANT_TO_READ);
            verifyNoInteractions(restTemplate); // no Google API call needed
        }

        @Test
        @DisplayName("defaults to WANT_TO_READ when initialStatus is null")
        void defaultsToWantToRead() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(false);
            when(bookRepository.findByGoogleBooksId(GOOGLE_ID)).thenReturn(Optional.of(book));
            when(userBookRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

            bookLibraryService.saveBook(GOOGLE_ID, USER_EMAIL, saveRequest(null));

            ArgumentCaptor<UserBook> captor = ArgumentCaptor.forClass(UserBook.class);
            verify(userBookRepository).save(captor.capture());
            assertThat(captor.getValue().getReadingStatus()).isEqualTo(ReadingStatus.WANT_TO_READ);
        }

        @Test
        @DisplayName("uses provided initialStatus when set")
        void usesProvidedInitialStatus() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(false);
            when(bookRepository.findByGoogleBooksId(GOOGLE_ID)).thenReturn(Optional.of(book));
            when(userBookRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

            bookLibraryService.saveBook(GOOGLE_ID, USER_EMAIL, saveRequest(ReadingStatus.READING));

            ArgumentCaptor<UserBook> captor = ArgumentCaptor.forClass(UserBook.class);
            verify(userBookRepository).save(captor.capture());
            assertThat(captor.getValue().getReadingStatus()).isEqualTo(ReadingStatus.READING);
        }

        @Test
        @DisplayName("creates book from frontend data when not in DB and bookData present")
        void createsBookFromFrontendData() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(false);
            when(bookRepository.findByGoogleBooksId(GOOGLE_ID)).thenReturn(Optional.empty());

            SaveBookRequest.BookDataDTO dto = new SaveBookRequest.BookDataDTO();
            dto.setTitle("Effective Java");
            dto.setAuthors(List.of("Joshua Bloch"));
            dto.setPublisher("Addison-Wesley");
            dto.setPageCount(412);

            SaveBookRequest req = new SaveBookRequest();
            req.setBookData(dto);

            when(bookRepository.save(any(Book.class))).thenAnswer(inv -> inv.getArgument(0));
            when(userBookRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

            bookLibraryService.saveBook(GOOGLE_ID, USER_EMAIL, req);

            ArgumentCaptor<Book> bookCaptor = ArgumentCaptor.forClass(Book.class);
            verify(bookRepository).save(bookCaptor.capture());
            assertThat(bookCaptor.getValue().getTitle()).isEqualTo("Effective Java");
            assertThat(bookCaptor.getValue().getAuthors()).isEqualTo("Joshua Bloch");
            verifyNoInteractions(restTemplate);
        }

        @Test
        @DisplayName("joins multiple authors with comma when creating from frontend data")
        void joinsMultipleAuthors() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(false);
            when(bookRepository.findByGoogleBooksId(GOOGLE_ID)).thenReturn(Optional.empty());

            SaveBookRequest.BookDataDTO dto = new SaveBookRequest.BookDataDTO();
            dto.setTitle("Book");
            dto.setAuthors(List.of("Author A", "Author B"));

            SaveBookRequest req = new SaveBookRequest();
            req.setBookData(dto);

            when(bookRepository.save(any(Book.class))).thenAnswer(inv -> inv.getArgument(0));
            when(userBookRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

            bookLibraryService.saveBook(GOOGLE_ID, USER_EMAIL, req);

            ArgumentCaptor<Book> captor = ArgumentCaptor.forClass(Book.class);
            verify(bookRepository).save(captor.capture());
            assertThat(captor.getValue().getAuthors()).isEqualTo("Author A, Author B");
        }

        @Test
        @DisplayName("fetches from Google API when not in DB and no frontend data")
        void fetchesFromGoogleWhenNoCachedData() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(false);
            when(bookRepository.findByGoogleBooksId(GOOGLE_ID)).thenReturn(Optional.empty());

            Map<String, Object> volumeInfoMap = Map.of(
                    "title", "Refactoring",
                    "authors", List.of("Martin Fowler")
            );
            Map<String, Object> googleResponse = Map.of("volumeInfo", volumeInfoMap);

            when(restTemplate.getForObject(contains(GOOGLE_ID), eq(Map.class)))
                    .thenReturn(googleResponse);
            when(bookRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
            when(userBookRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

            bookLibraryService.saveBook(GOOGLE_ID, USER_EMAIL, new SaveBookRequest());

            verify(restTemplate).getForObject(contains(GOOGLE_ID), eq(Map.class));
        }

        @Test
        @DisplayName("throws NOT_FOUND when user does not exist")
        void userNotFound() {
            when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.empty());

            assertThatThrownBy(() ->
                    bookLibraryService.saveBook(GOOGLE_ID, USER_EMAIL, new SaveBookRequest()))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("User not found")
                    .extracting("status").isEqualTo(HttpStatus.NOT_FOUND);

            verifyNoInteractions(userBookRepository, bookRepository);
        }

        @Test
        @DisplayName("throws CONFLICT when book is already saved")
        void bookAlreadySaved() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(true);

            assertThatThrownBy(() ->
                    bookLibraryService.saveBook(GOOGLE_ID, USER_EMAIL, new SaveBookRequest()))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("already saved")
                    .extracting("status").isEqualTo(HttpStatus.CONFLICT);

            verify(bookRepository, never()).findByGoogleBooksId(any());
        }

        @Test
        @DisplayName("throws BAD_GATEWAY when Google API call fails")
        void googleApiFailure() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(false);
            when(bookRepository.findByGoogleBooksId(GOOGLE_ID)).thenReturn(Optional.empty());
            when(restTemplate.getForObject(any(String.class), eq(Map.class)))
                    .thenThrow(new RuntimeException("connection refused"));

            assertThatThrownBy(() ->
                    bookLibraryService.saveBook(GOOGLE_ID, USER_EMAIL, new SaveBookRequest()))
                    .isInstanceOf(ApiException.class)
                    .extracting("status").isEqualTo(HttpStatus.BAD_GATEWAY);
        }

        @Test
        @DisplayName("throws NOT_FOUND when Google API returns response with no volumeInfo")
        void googleApiReturnsNoVolumeInfo() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(false);
            when(bookRepository.findByGoogleBooksId(GOOGLE_ID)).thenReturn(Optional.empty());
            when(restTemplate.getForObject(any(String.class), eq(Map.class)))
                    .thenReturn(Map.of("kind", "books#volume")); // no volumeInfo key

            assertThatThrownBy(() ->
                    bookLibraryService.saveBook(GOOGLE_ID, USER_EMAIL, new SaveBookRequest()))
                    .isInstanceOf(ApiException.class)
                    .extracting("status").isEqualTo(HttpStatus.NOT_FOUND);
        }
    }

    // =========================================================================
    // unSaveBook
    // =========================================================================
    @Nested
    @DisplayName("unSaveBook")
    class UnSaveBook {

        @Test
        @DisplayName("deletes UserBook when book exists in library")
        void deletesSavedBook() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(true);

            bookLibraryService.unSaveBook(GOOGLE_ID, USER_EMAIL);

            verify(userBookRepository).deleteByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID);
        }

        @Test
        @DisplayName("throws NOT_FOUND when book is not in user's library")
        void bookNotInLibrary() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(false);

            assertThatThrownBy(() -> bookLibraryService.unSaveBook(GOOGLE_ID, USER_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Book not found in library")
                    .extracting("status").isEqualTo(HttpStatus.NOT_FOUND);

            verify(userBookRepository, never()).deleteByUserIdAndBookGoogleBooksId(any(), any());
        }

        @Test
        @DisplayName("throws NOT_FOUND when user does not exist")
        void userNotFound() {
            when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> bookLibraryService.unSaveBook(GOOGLE_ID, USER_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("User not found");

            verifyNoInteractions(userBookRepository);
        }
    }

    // =========================================================================
    // isBookSaved
    // =========================================================================
    @Nested
    @DisplayName("isBookSaved")
    class IsBookSaved {

        @Test
        @DisplayName("returns true when book is in user's library")
        void returnsTrueWhenSaved() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(true);

            assertThat(bookLibraryService.isBookSaved(GOOGLE_ID, USER_EMAIL)).isTrue();
        }

        @Test
        @DisplayName("returns false when book is not in user's library")
        void returnsFalseWhenNotSaved() {
            stubUser();
            when(userBookRepository.existsByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(false);

            assertThat(bookLibraryService.isBookSaved(GOOGLE_ID, USER_EMAIL)).isFalse();
        }

        @Test
        @DisplayName("throws NOT_FOUND when user does not exist")
        void userNotFound() {
            when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> bookLibraryService.isBookSaved(GOOGLE_ID, USER_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("User not found");
        }
    }

    // =========================================================================
    // getUserLibrary
    // =========================================================================
    @Nested
    @DisplayName("getUserLibrary")
    class GetUserLibrary {

        @Test
        @DisplayName("returns paged SavedBookResponse for user's library")
        void returnsLibraryPage() {
            stubUser();
            Pageable pageable = PageRequest.of(0, 10);
            UserBook ub = userBook(ReadingStatus.READING);
            when(userBookRepository.findByUserIdOrderByCreatedAtDesc(USER_ID, pageable))
                    .thenReturn(new PageImpl<>(List.of(ub)));

            Page<SavedBookResponse> result = bookLibraryService.getUserLibrary(USER_EMAIL, pageable);

            assertThat(result.getContent()).hasSize(1);
            assertThat(result.getContent().get(0).isSaved()).isTrue();
        }

        @Test
        @DisplayName("returns empty page when library is empty")
        void returnsEmptyPage() {
            stubUser();
            Pageable pageable = PageRequest.of(0, 10);
            when(userBookRepository.findByUserIdOrderByCreatedAtDesc(USER_ID, pageable))
                    .thenReturn(new PageImpl<>(List.of()));

            Page<SavedBookResponse> result = bookLibraryService.getUserLibrary(USER_EMAIL, pageable);

            assertThat(result.getContent()).isEmpty();
        }

        @Test
        @DisplayName("throws NOT_FOUND when user does not exist")
        void userNotFound() {
            when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> bookLibraryService.getUserLibrary(USER_EMAIL, Pageable.unpaged()))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("User not found");
        }
    }

    // =========================================================================
    // getBooksByStatus
    // =========================================================================
    @Nested
    @DisplayName("getBooksByStatus")
    class GetBooksByStatus {

        @Test
        @DisplayName("returns only books matching the given ReadingStatus")
        void filtersByStatus() {
            stubUser();
            Pageable pageable = PageRequest.of(0, 10);
            UserBook ub = userBook(ReadingStatus.COMPLETED);
            when(userBookRepository.findByUserIdAndReadingStatus(USER_ID, ReadingStatus.COMPLETED, pageable))
                    .thenReturn(new PageImpl<>(List.of(ub)));

            Page<SavedBookResponse> result =
                    bookLibraryService.getBooksByStatus(USER_EMAIL, ReadingStatus.COMPLETED, pageable);

            assertThat(result.getContent()).hasSize(1);
            assertThat(result.getContent().get(0).getReadingStatus()).isEqualTo(ReadingStatus.COMPLETED);
        }
    }

    // =========================================================================
    // updateSavedBook
    // =========================================================================
    @Nested
    @DisplayName("updateSavedBook")
    class UpdateSavedBook {

        @Test
        @DisplayName("updates all provided fields and returns updated response")
        void updatesAllFields() {
            stubUser();
            UserBook ub = userBook(ReadingStatus.WANT_TO_READ);
            when(userBookRepository.findByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(Optional.of(ub));
            when(userBookRepository.save(ub)).thenReturn(ub);

            UpdateSavedBookRequest req = new UpdateSavedBookRequest();
            req.setReadingStatus(ReadingStatus.READING);
            req.setNotes("Updated notes");
            req.setCurrentPage(120);
            req.setRating(5);

            SavedBookResponse response = bookLibraryService.updateSavedBook(GOOGLE_ID, USER_EMAIL, req);

            assertThat(ub.getReadingStatus()).isEqualTo(ReadingStatus.READING);
            assertThat(ub.getNotes()).isEqualTo("Updated notes");
            assertThat(ub.getCurrentPage()).isEqualTo(120);
            assertThat(ub.getRating()).isEqualTo(5);
            assertThat(response.isSaved()).isTrue();
        }

        @Test
        @DisplayName("does not overwrite fields left null in request")
        void skipsNullFields() {
            stubUser();
            UserBook ub = userBook(ReadingStatus.READING);
            ub.setNotes("Original notes");
            when(userBookRepository.findByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(Optional.of(ub));
            when(userBookRepository.save(ub)).thenReturn(ub);

            UpdateSavedBookRequest req = new UpdateSavedBookRequest();
            // only update rating, leave everything else null
            req.setRating(4);

            bookLibraryService.updateSavedBook(GOOGLE_ID, USER_EMAIL, req);

            assertThat(ub.getReadingStatus()).isEqualTo(ReadingStatus.READING); // unchanged
            assertThat(ub.getNotes()).isEqualTo("Original notes");              // unchanged
            assertThat(ub.getRating()).isEqualTo(4);
        }

        @Test
        @DisplayName("throws NOT_FOUND when book is not in user's library")
        void bookNotFound() {
            stubUser();
            when(userBookRepository.findByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(Optional.empty());

            assertThatThrownBy(() ->
                    bookLibraryService.updateSavedBook(GOOGLE_ID, USER_EMAIL, new UpdateSavedBookRequest()))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Book not found in library")
                    .extracting("status").isEqualTo(HttpStatus.NOT_FOUND);
        }
    }

    // =========================================================================
    // getLibraryStats
    // =========================================================================
    @Nested
    @DisplayName("getLibraryStats")
    class GetLibraryStats {

        @Test
        @DisplayName("aggregates counts from all ReadingStatus values")
        void aggregatesStats() {
            stubUser();
            when(userBookRepository.countByUserId(USER_ID)).thenReturn(20L);
            when(userBookRepository.countByUserIdAndReadingStatus(USER_ID, ReadingStatus.WANT_TO_READ)).thenReturn(5L);
            when(userBookRepository.countByUserIdAndReadingStatus(USER_ID, ReadingStatus.READING)).thenReturn(3L);
            when(userBookRepository.countByUserIdAndReadingStatus(USER_ID, ReadingStatus.COMPLETED)).thenReturn(8L);
            when(userBookRepository.countByUserIdAndReadingStatus(USER_ID, ReadingStatus.ON_HOLD)).thenReturn(2L);
            when(userBookRepository.countByUserIdAndReadingStatus(USER_ID, ReadingStatus.DNF)).thenReturn(2L);
            when(userBookRepository.getTotalPagesReadByUserId(USER_ID)).thenReturn(4200L);

            LibraryStatsResponse stats = bookLibraryService.getLibraryStats(USER_EMAIL);

            assertThat(stats.getTotalBooks()).isEqualTo(20L);
            assertThat(stats.getWantToRead()).isEqualTo(5L);
            assertThat(stats.getCurrentlyReading()).isEqualTo(3L);
            assertThat(stats.getCompleted()).isEqualTo(8L);
            assertThat(stats.getOnHold()).isEqualTo(2L);
            assertThat(stats.getDnf()).isEqualTo(2L);
            assertThat(stats.getTotalPagesRead()).isEqualTo(4200L);
        }
    }

    // =========================================================================
    // getSavedBookDetails
    // =========================================================================
    @Nested
    @DisplayName("getSavedBookDetails")
    class GetSavedBookDetails {

        @Test
        @DisplayName("returns mapped SavedBookResponse for an existing UserBook")
        void returnsDetails() {
            stubUser();
            UserBook ub = userBook(ReadingStatus.READING);
            when(userBookRepository.findByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(Optional.of(ub));

            SavedBookResponse response = bookLibraryService.getSavedBookDetails(GOOGLE_ID, USER_EMAIL);

            assertThat(response.getGoogleBooksId()).isEqualTo(GOOGLE_ID);
            assertThat(response.getTitle()).isEqualTo("Clean Code");
            assertThat(response.isSaved()).isTrue();
        }

        @Test
        @DisplayName("throws NOT_FOUND when UserBook does not exist")
        void bookNotFound() {
            stubUser();
            when(userBookRepository.findByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(Optional.empty());

            assertThatThrownBy(() -> bookLibraryService.getSavedBookDetails(GOOGLE_ID, USER_EMAIL))
                    .isInstanceOf(ApiException.class)
                    .hasMessageContaining("Book not found in library")
                    .extracting("status").isEqualTo(HttpStatus.NOT_FOUND);
        }
    }

    // =========================================================================
    // mapToSavedBookResponse — reading progress calculation
    // =========================================================================
    @Nested
    @DisplayName("reading progress calculation")
    class ReadingProgress {

        @Test
        @DisplayName("calculates progress as (currentPage * 100) / pageCount")
        void calculatesProgress() {
            stubUser();
            UserBook ub = userBook(ReadingStatus.READING);
            ub.setCurrentPage(100); // 100 / 431 pages = 23%
            when(userBookRepository.findByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(Optional.of(ub));

            SavedBookResponse response = bookLibraryService.getSavedBookDetails(GOOGLE_ID, USER_EMAIL);

            assertThat(response.getReadingProgress()).isEqualTo((100 * 100) / 431);
        }

        @Test
        @DisplayName("returns null progress when currentPage is null")
        void nullCurrentPage() {
            stubUser();
            UserBook ub = userBook(ReadingStatus.READING);
            ub.setCurrentPage(null);
            when(userBookRepository.findByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(Optional.of(ub));

            SavedBookResponse response = bookLibraryService.getSavedBookDetails(GOOGLE_ID, USER_EMAIL);

            assertThat(response.getReadingProgress()).isNull();
        }

        @Test
        @DisplayName("returns null progress when book pageCount is null")
        void nullPageCount() {
            book.setPageCount(null);
            stubUser();
            UserBook ub = userBook(ReadingStatus.READING);
            ub.setCurrentPage(50);
            when(userBookRepository.findByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(Optional.of(ub));

            SavedBookResponse response = bookLibraryService.getSavedBookDetails(GOOGLE_ID, USER_EMAIL);

            assertThat(response.getReadingProgress()).isNull();
        }

        @Test
        @DisplayName("returns null progress when pageCount is zero (avoids division by zero)")
        void zeroPageCount() {
            book.setPageCount(0);
            stubUser();
            UserBook ub = userBook(ReadingStatus.READING);
            ub.setCurrentPage(10);
            when(userBookRepository.findByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(Optional.of(ub));

            SavedBookResponse response = bookLibraryService.getSavedBookDetails(GOOGLE_ID, USER_EMAIL);

            assertThat(response.getReadingProgress()).isNull();
        }
    }

    // =========================================================================
    // parseJsonArray (tested indirectly via mapToSavedBookResponse)
    // =========================================================================
    @Nested
    @DisplayName("parseJsonArray – author/category parsing")
    class ParseJsonArray {

        private SavedBookResponse responseFor(String authors, String categories) {
            book.setAuthors(authors);
            book.setCategories(categories);
            stubUser();
            UserBook ub = userBook(ReadingStatus.READING);
            when(userBookRepository.findByUserIdAndBookGoogleBooksId(USER_ID, GOOGLE_ID))
                    .thenReturn(Optional.of(ub));
            return bookLibraryService.getSavedBookDetails(GOOGLE_ID, USER_EMAIL);
        }

        @Test
        @DisplayName("parses a valid JSON array correctly")
        void parsesValidJsonArray() {
            SavedBookResponse response = responseFor(
                    "[\"Author A\", \"Author B\"]", "[\"Fiction\"]");
            assertThat(response.getAuthors()).containsExactly("Author A", "Author B");
            assertThat(response.getCategories()).containsExactly("Fiction");
        }

        @Test
        @DisplayName("returns empty list when authors field is null")
        void nullReturnsEmptyList() {
            SavedBookResponse response = responseFor(null, null);
            assertThat(response.getAuthors()).isEmpty();
            assertThat(response.getCategories()).isEmpty();
        }

        @Test
        @DisplayName("falls back to comma-split for plain comma-separated strings")
        void commaSeparatedFallback() {
            SavedBookResponse response = responseFor("Author A, Author B", "Fiction, Fantasy");
            assertThat(response.getAuthors()).containsExactly("Author A", "Author B");
        }

        @Test
        @DisplayName("wraps a single plain string value in a list")
        void singleValueFallback() {
            SavedBookResponse response = responseFor("Single Author", "Fiction");
            assertThat(response.getAuthors()).containsExactly("Single Author");
        }
    }
}
