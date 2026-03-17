package com.fortread.backend.forts.service;

import com.fortread.backend.forts.dto.CreatePostRequest;
import com.fortread.backend.forts.dto.PostResponse;
import com.fortread.backend.forts.dto.UpdatePostRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface PostService {

    // Post CRUD
    PostResponse createPost(String fortName, CreatePostRequest request, String userEmail);
    PostResponse getPost(Long postId, String userEmail);
    Page<PostResponse> getFortPosts(String fortName, String sortBy, Pageable pageable, String userEmail);
    PostResponse updatePost(Long postId, UpdatePostRequest request, String userEmail);
    void deletePost(Long postId, String userEmail);

    // User posts
    Page<PostResponse> getUserPosts(String userEmail, Pageable pageable);
}
