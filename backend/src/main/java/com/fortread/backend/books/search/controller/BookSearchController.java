package com.fortread.backend.books.search.controller;

import com.fortread.backend.auth.security.CustomUserDetailsService;
import com.fortread.backend.books.search.dto.BookDetailResponse;
import com.fortread.backend.books.search.dto.BookSearchResponse;
import com.fortread.backend.books.search.service.BookSearchService;
import com.fortread.backend.common.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;


/**
 * REST controller for book operations
 * Endpoints:
 * -
 */
@RestController
@RequestMapping("/api/books")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:5173")
public class BookSearchController {

    private final BookSearchService bookSearchService;



/**
 * Search for books
 */

 @GetMapping("/search")
    public ResponseEntity<ApiResponse<BookSearchResponse>> searchBooks(
            @RequestParam(name="q") String query,
            @RequestParam(name="page",defaultValue = "0") int page,
            @RequestParam(name="size",defaultValue = "10")int size,
            Authentication authentication
            ){

        String userEmail= extractUserEmail(authentication);

        BookSearchResponse results=bookSearchService.searchBooks(query,page,size,userEmail);

        ApiResponse<BookSearchResponse> response=ApiResponse.success(
                results,
                "Books retrieved successfully"
        );

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{googleBooksId}")
    public ResponseEntity<ApiResponse<BookDetailResponse>>  getBookDetails(
            @PathVariable String googleBooksId,
            Authentication authentication){

     String userEmail=extractUserEmail(authentication);

        BookDetailResponse book = bookSearchService.getBookDetails(googleBooksId, userEmail);

        ApiResponse<BookDetailResponse> response=ApiResponse.success(
                book,
                "Book details retrieved successfully"
        );

        return ResponseEntity.ok(response);

    }


/**
 * Helper method to extract email from either OAuth2User or UserDetails
 */

private String extractUserEmail(Authentication authentication) {
        if (authentication == null) {
            return null;
        }

        Object principal = authentication.getPrincipal();

        // Case 1: OAuth2User (right after Google login)
        if (principal instanceof OAuth2User) {
            OAuth2User oAuth2User = (OAuth2User) principal;
            return oAuth2User.getAttribute("email");
        }

        // Case 2: UserDetails (JWT-authenticated requests)
        if (principal instanceof UserDetails) {
            UserDetails userDetails = (UserDetails) principal;
            return userDetails.getUsername(); // Username is email
        }

        // Case 3: Anonymous/unauthenticated
        return null;
    }












 }
