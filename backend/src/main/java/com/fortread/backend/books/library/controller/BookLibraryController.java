package com.fortread.backend.books.library.controller;

import com.fortread.backend.books.library.dto.LibraryStatsResponse;
import com.fortread.backend.books.library.dto.SaveBookRequest;
import com.fortread.backend.books.library.dto.SavedBookResponse;
import com.fortread.backend.books.library.dto.UpdateSavedBookRequest;
import com.fortread.backend.books.library.service.BookLibraryService;
import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.domain.book.enums.ReadingStatus;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/library")
@RequiredArgsConstructor
public class BookLibraryController {
    private final BookLibraryService bookLibraryService;

    /**
     * Saves a book to user's library
     * POST /api/library/books/{googleBooksId}
     */
    @PostMapping("/books/{googleBooksId}")
    public ResponseEntity<ApiResponse<SavedBookResponse>> saveBook(
            @PathVariable String googleBooksId,
            @Valid @RequestBody(required = false) SaveBookRequest request,
            Authentication authentication) {

        String userEmail = authentication.getName();
        SaveBookRequest saveRequest = request != null ? request : new SaveBookRequest();

        SavedBookResponse response = bookLibraryService.saveBook(
                googleBooksId, userEmail, saveRequest);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(response, "Book saved to library successfully"));
    }

    /**
     * Removes a book from user's library
     * DELETE /api/library/books/{googleBooksId}
     */
    @DeleteMapping("/books/{googleBooksId}")
    public ResponseEntity<ApiResponse<Void>> unsaveBook(
            @PathVariable String googleBooksId,
            Authentication authentication) {

        String userEmail = authentication.getName();
        bookLibraryService.unSaveBook(googleBooksId, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success("Book removed from library successfully")
        );
    }

    /**
     * Gets saved book details
     * GET /api/library/books/{googleBooksId}
     */
    @GetMapping("/books/{googleBooksId}")
    public ResponseEntity<ApiResponse<SavedBookResponse>> getSavedBook(
            @PathVariable String googleBooksId,
            Authentication authentication) {

        if (authentication == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");
        }
        String userEmail = authentication.getName();
        SavedBookResponse response = bookLibraryService.getSavedBookDetails(
                googleBooksId, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(response, "Saved book retrieved successfully")
        );
    }

    /**
     * Check if a book is saved
     * GET /api/library/books/{googleBooksId}/is-saved
     */
    @GetMapping("/books/{googleBooksId}/is-saved")
    public ResponseEntity<ApiResponse<Boolean>> isBookSaved(
            @PathVariable String googleBooksId,
            Authentication authentication) {

        if (authentication == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");
        }

        String userEmail = authentication.getName();
        boolean isSaved = bookLibraryService.isBookSaved(googleBooksId, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(isSaved, "Book saved status retrieved successfully")
        );
    }

    /**
     * Updates saved book (status, notes, progress, rating)
     * PUT /api/library/books/{googleBooksId}
     */
    @PutMapping("/books/{googleBooksId}")
    public ResponseEntity<ApiResponse<SavedBookResponse>> updateSavedBook(
            @PathVariable String googleBooksId,
            @Valid @RequestBody UpdateSavedBookRequest request,
            Authentication authentication) {

        String userEmail = authentication.getName();
        SavedBookResponse response = bookLibraryService.updateSavedBook(
                googleBooksId, userEmail, request);

        return ResponseEntity.ok(
                ApiResponse.success(response, "Saved book updated successfully")
        );
    }

    /**
     * Get user's library with optional status filter
     * GET /api/library/books?status=READING&page=0&size=20
     */
    @GetMapping("/books")
    public ResponseEntity<ApiResponse<Page<SavedBookResponse>>> getUserLibrary(
            @RequestParam(required = false) ReadingStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {

        String userEmail = authentication.getName();
        Pageable pageable = PageRequest.of(page, size);

        Page<SavedBookResponse> response = status != null
                ? bookLibraryService.getBooksByStatus(userEmail, status, pageable)
                : bookLibraryService.getUserLibrary(userEmail, pageable);

        String message = status != null
                ? "Books with status " + status + " retrieved successfully"
                : "User library retrieved successfully";

        return ResponseEntity.ok(
                ApiResponse.success(response, message)
        );
    }

    /**
     * Get library statistics
     * GET /api/library/stats
     */
    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<LibraryStatsResponse>> getLibraryStats(
            Authentication authentication) {


        if (authentication == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");
        }

        String userEmail = authentication.getName();
        LibraryStatsResponse stats = bookLibraryService.getLibraryStats(userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(stats, "Library statistics retrieved successfully")
        );
    }


}
