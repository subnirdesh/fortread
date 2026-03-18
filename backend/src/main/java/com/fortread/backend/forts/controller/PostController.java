package com.fortread.backend.forts.controller;

import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.forts.dto.CreatePostRequest;
import com.fortread.backend.forts.dto.PostResponse;
import com.fortread.backend.forts.dto.UpdatePostRequest;
import com.fortread.backend.forts.service.PostService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/forts")
@RequiredArgsConstructor

public class PostController {
    private final PostService postService;

    /**
     * Create a post in a fort
     */
    @PostMapping("/{fortName}/posts")
    public ResponseEntity<ApiResponse<PostResponse>> createPost(
            @PathVariable String fortName,
            @Valid @RequestBody CreatePostRequest request,
            Authentication authentication) {

        String userEmail = authentication.getName();
        PostResponse post = postService.createPost(fortName, request, userEmail);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(post, "Post created successfully"));
    }

    /**
     * Get posts in a fort
     */
    @GetMapping("/{fortName}/posts")
    public ResponseEntity<ApiResponse<Page<PostResponse>>> getFortPosts(
            @PathVariable String fortName,
            @RequestParam(defaultValue = "new") String sort, // "new", "hot"
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size,
            Authentication authentication) {

        String userEmail = authentication != null ? authentication.getName() : null;
        Pageable pageable = PageRequest.of(page, size);

        Page<PostResponse> posts = postService.getFortPosts(fortName, sort, pageable, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(posts, "Posts retrieved successfully"));
    }

    /**
     * Get single post
     */
    @GetMapping("/posts/{postId}")
    public ResponseEntity<ApiResponse<PostResponse>> getPost(
            @PathVariable Long postId,
            Authentication authentication) {

        String userEmail = authentication != null ? authentication.getName() : null;
        PostResponse post = postService.getPost(postId, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(post, "Post retrieved successfully"));
    }

    /**
     * Update post
     */
    @PutMapping("/posts/{postId}")
    public ResponseEntity<ApiResponse<PostResponse>> updatePost(
            @PathVariable Long postId,
            @Valid @RequestBody UpdatePostRequest request,
            Authentication authentication) {

        String userEmail = authentication.getName();
        PostResponse post = postService.updatePost(postId, request, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(post, "Post updated successfully"));
    }

    /**
     * Delete post
     */
    @DeleteMapping("/posts/{postId}")
    public ResponseEntity<ApiResponse<Void>> deletePost(
            @PathVariable Long postId,
            Authentication authentication) {

        String userEmail = authentication.getName();
        postService.deletePost(postId, userEmail);

        return ResponseEntity.ok(
                ApiResponse.success(null, "Post deleted successfully"));
    }

    /**
     * Get user's posts
     */
    @GetMapping("/my/posts")
    public ResponseEntity<ApiResponse<Page<PostResponse>>> getMyPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size,
            Authentication authentication) {

        String userEmail = authentication.getName();
        Pageable pageable = PageRequest.of(page, size);

        Page<PostResponse> posts = postService.getUserPosts(userEmail, pageable);

        return ResponseEntity.ok(
                ApiResponse.success(posts, "Your posts retrieved successfully"));
    }


}
