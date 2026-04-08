package com.fortread.backend.books.library.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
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
import com.fortread.backend.integration.googlebooks.dto.GoogleVolumeInfo;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookLibraryServiceImpl implements BookLibraryService {

    private final BookRepository bookRepository;
    private final UserBookRepository userBookRepository;
    private final UserRepository userRepository;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    private static final String GOOGLE_BOOKS_API = "https://www.googleapis.com/books/v1/volumes/";


    @Override
    public SavedBookResponse saveBook(String googleBooksId, String userEmail, SaveBookRequest request) {
        log.info("Saving book {} for user {} ", googleBooksId, userEmail);

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ApiException(
                        "User not found",
                        HttpStatus.NOT_FOUND
                ));

        //Checking if book already saved
        if (userBookRepository.existsByUserIdAndBookGoogleBooksId(user.getId(), googleBooksId)) {
            throw new ApiException(
                    "Book already saved",
                    HttpStatus.CONFLICT
            );
        }

        // Smart book retrieval strategy
        Book book = getOrCreateBook(googleBooksId, request.getBookData());

        // Creating UserBook Entity
        UserBook userBook=UserBook.builder()
                .user(user)
                .book(book)
                .readingStatus(request.getInitialStatus()!=null?
                        request.getInitialStatus():ReadingStatus.WANT_TO_READ)
                .notes(request.getNotes())
                .build();

        userBookRepository.save(userBook);

        return mapToSavedBookResponse(userBook);
    }

    @Override
    @Transactional
    public void unSaveBook(String googleBooksId, String userEmail) {
        log.info("Removing book {} for user {}", googleBooksId, userEmail);

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ApiException(
                        "User not found",
                         HttpStatus.NOT_FOUND));

        if (!userBookRepository.existsByUserIdAndBookGoogleBooksId(user.getId(), googleBooksId)) {
            throw new ApiException(
                    "Book not found in library",
                    HttpStatus.NOT_FOUND);
        }

        userBookRepository.deleteByUserIdAndBookGoogleBooksId(user.getId(), googleBooksId);
    }

    @Override
    public boolean isBookSaved(String googleBooksId, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ApiException("User not found",
                        HttpStatus.NOT_FOUND
                ));

        return userBookRepository.existsByUserIdAndBookGoogleBooksId(user.getId(), googleBooksId);
    }

    @Override
    public Page<SavedBookResponse> getUserLibrary(String userEmail, Pageable pageable) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ApiException("User not found",
                        HttpStatus.NOT_FOUND));

        Page<UserBook> userBooks = userBookRepository.findByUserIdOrderByCreatedAtDesc(
                user.getId(), pageable);

        return userBooks.map(this::mapToSavedBookResponse);
    }

    @Override
    public Page<SavedBookResponse> getBooksByStatus(String userEmail, ReadingStatus status, Pageable pageable) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ApiException("User not found",
                        HttpStatus.NOT_FOUND));

        Page<UserBook> userBooks = userBookRepository.findByUserIdAndReadingStatus(
                user.getId(), status, pageable);

        return userBooks.map(this::mapToSavedBookResponse);
    }

    @Override
    public SavedBookResponse updateSavedBook(String googleBooksId, String userEmail, UpdateSavedBookRequest request) {
        log.info("Updating saved book {} for user {}", googleBooksId, userEmail);

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        UserBook userBook = userBookRepository.findByUserIdAndBookGoogleBooksId(
                        user.getId(), googleBooksId)
                .orElseThrow(() -> new ApiException("Book not found in library",
                        HttpStatus.NOT_FOUND));

        // Updating fields
        if (request.getReadingStatus() != null) {
            userBook.setReadingStatus(request.getReadingStatus());
        }
        if (request.getNotes() != null) {
            userBook.setNotes(request.getNotes());
        }
        if (request.getCurrentPage() != null) {
            userBook.setCurrentPage(request.getCurrentPage());
        }
        if (request.getRating() != null) {
            userBook.setRating(request.getRating());
        }

        userBook = userBookRepository.save(userBook);

        return mapToSavedBookResponse(userBook);
    }

    @Override
    public LibraryStatsResponse getLibraryStats(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        long totalBooks = userBookRepository.countByUserId(user.getId());
        long wantToRead = userBookRepository.countByUserIdAndReadingStatus(
                user.getId(), ReadingStatus.WANT_TO_READ);
        long currentlyReading = userBookRepository.countByUserIdAndReadingStatus(
                user.getId(), ReadingStatus.READING);
        long completed = userBookRepository.countByUserIdAndReadingStatus(
                user.getId(), ReadingStatus.COMPLETED);
        long onHold = userBookRepository.countByUserIdAndReadingStatus(
                user.getId(), ReadingStatus.ON_HOLD);
        long dnf = userBookRepository.countByUserIdAndReadingStatus(
                user.getId(), ReadingStatus.DNF);
        long totalPagesRead = userBookRepository.getTotalPagesReadByUserId(user.getId());

        return LibraryStatsResponse.builder()
                .totalBooks(totalBooks)
                .wantToRead(wantToRead)
                .currentlyReading(currentlyReading)
                .completed(completed)
                .onHold(onHold)
                .dnf(dnf)
                .totalPagesRead(totalPagesRead)
                .build();
    }

    @Override
    public SavedBookResponse getSavedBookDetails(String googleBooksId, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        UserBook userBook = userBookRepository.findByUserIdAndBookGoogleBooksId(
                        user.getId(), googleBooksId)
                .orElseThrow(() -> new ApiException("Book not found in library",
                        HttpStatus.NOT_FOUND));

        return mapToSavedBookResponse(userBook);
    }


// ==========================================
// HELPER METHODS
// ==========================================




    private Book fetchAndSaveFromGoogle(String googleBooksId) {
        log.info("Fetching book {} from Google Books API", googleBooksId);

        try {
            // Use the SINGLE VOLUME endpoint (not search endpoint)
            String url = GOOGLE_BOOKS_API + googleBooksId;

            // Fetch as a Map first (since response structure is different)
            Map<String, Object> response = restTemplate.getForObject(url, Map.class);

            if (response == null || !response.containsKey("volumeInfo")) {
                throw new ApiException(
                        "Book not found in Google Books: " + googleBooksId,
                        HttpStatus.NOT_FOUND
                );
            }

            // Parse volumeInfo from the response
            ObjectMapper mapper = new ObjectMapper();
            GoogleVolumeInfo volumeInfo = mapper.convertValue(
                    response.get("volumeInfo"),
                    GoogleVolumeInfo.class
            );

            // Build and save Book entity
            Book book = Book.builder()
                    .googleBooksId(googleBooksId)
                    .title(volumeInfo.getTitle())
                    .authors(volumeInfo.getAuthors() != null
                            ? String.join(", ", volumeInfo.getAuthors())
                            : null)
                    .publisher(volumeInfo.getPublisher())
                    .publishedDate(volumeInfo.getPublishedDate())
                    .description(volumeInfo.getDescription())
                    .coverImage(extractCoverImage(volumeInfo.getImageLinks()))
                    .isbn(volumeInfo.getIsbn())
                    .pageCount(volumeInfo.getPageCount())
                    .categories(volumeInfo.getCategories() != null
                            ? String.join(", ", volumeInfo.getCategories())
                            : null)
                    .build();

            return bookRepository.save(book);

        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error fetching book from Google API", e);
            throw new ApiException(
                    "Failed to fetch book from Google Books",
                    HttpStatus.BAD_GATEWAY
            );
        }
    }


    private Book getOrCreateBook(String googleBooksId, SaveBookRequest.BookDataDTO bookData) {
        // Strategy 1: Check if already in database
        Optional<Book> existingBook = bookRepository.findByGoogleBooksId(googleBooksId);
        if (existingBook.isPresent()) {
            log.info("Book {} found in database, reusing cached data", googleBooksId);
            return existingBook.get();
        }

        // Strategy 2: Use data from frontend
        if (bookData != null && bookData.getTitle() != null) {
            log.info("Creating book {} from frontend data (avoiding API call)", googleBooksId);
            return createBookFromFrontendData(googleBooksId, bookData);
        }

        // Strategy 3: Fetch from Google API (last resort)
        log.info("Fetching book {} from Google Books API", googleBooksId);
        return fetchAndSaveFromGoogle(googleBooksId);
    }

    private Book createBookFromFrontendData(String googleBooksId, SaveBookRequest.BookDataDTO bookData) {
        Book book = Book.builder()
                .googleBooksId(googleBooksId)
                .title(bookData.getTitle())
                .authors(bookData.getAuthors() != null ?
                        String.join(", ", bookData.getAuthors()) : null)
                .publisher(bookData.getPublisher())
                .publishedDate(bookData.getPublishedDate())
                .description(bookData.getDescription())
                .coverImage(bookData.getCoverImage())
                .isbn(bookData.getIsbn())
                .pageCount(bookData.getPageCount())
                .categories(bookData.getCategories() != null ?
                        String.join(", ", bookData.getCategories()) : null)
                .build();

        return bookRepository.save(book);
    }


    /**
     * Helper method to extract cover image URL from ImageLinks object
     */
    private String extractCoverImage(GoogleVolumeInfo.ImageLinks imageLinks) {
        if (imageLinks == null) {
            return null;
        }

        return imageLinks.getThumbnail() != null
                ? imageLinks.getThumbnail()
                : imageLinks.getSmallThumbnail();
    }

    private SavedBookResponse mapToSavedBookResponse(UserBook userBook){

        Book book=userBook.getBook();

        Integer readingProgress=null;

        if(userBook.getCurrentPage()!=null && book.getPageCount()!= null && book.getPageCount()>0){
            readingProgress=(userBook.getCurrentPage()*100)/book.getPageCount();
        }

        return SavedBookResponse.builder()
                .googleBooksId(book.getGoogleBooksId())
                .title(book.getTitle())
                .authors(parseJsonArray(book.getAuthors()))
                .coverImage(book.getCoverImage())
                .publisher(book.getPublisher())
                .publishedDate(book.getPublishedDate())
                .pageCount(book.getPageCount())
                .description(book.getDescription())
                .categories(parseJsonArray(book.getCategories()))
                .readingStatus(userBook.getReadingStatus())
                .notes(userBook.getNotes())
                .currentPage(userBook.getCurrentPage())
                .rating(userBook.getRating())
                .savedAt(userBook.getCreatedAt())
                .lastUpdatedAt(userBook.getUpdatedAt())
                .isSaved(true)
                .readingProgress(readingProgress)
                .build();

    }

    private String toJsonString(Object obj) {
        if (obj == null) return null;
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (JsonProcessingException e) {
            log.error("Error converting to JSON", e);
            return null;
        }
    }

    private List<String> parseJsonArray(String json) {
        if (json == null || json.isBlank()) return new ArrayList<>();

        try {
            // Try proper JSON first
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (JsonProcessingException e) {
            log.warn("Invalid JSON array, falling back to manual parsing: {}", json);

            // Case 1: looks like [something] but invalid JSON
            if (json.startsWith("[") && json.endsWith("]")) {
                String inner = json.substring(1, json.length() - 1);
                return Arrays.stream(inner.split(","))
                        .map(String::trim)
                        .map(s -> s.replaceAll("^\"|\"$", "")) // remove quotes if present
                        .filter(s -> !s.isEmpty())
                        .toList();
            }

            // Case 2: comma-separated string
            if (json.contains(",")) {
                return Arrays.stream(json.split(","))
                        .map(String::trim)
                        .toList();
            }

            // Case 3: single value
            return List.of(json.trim());
        }
    }


}
