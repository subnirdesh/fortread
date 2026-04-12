package com.fortread.backend.forts.service;

import com.fortread.backend.forts.dto.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface CommentService {
    CommentResponse createComment(Long postId, CreateCommentRequest request, String userEmail);

    List<CommentResponse> getPostComments(Long postId, String userEmail);

    CommentResponse updateComment(Long commentId, UpdateCommentRequest request, String userEmail);

    void deleteComment(Long commentId, String userEmail);

    void voteComment(Long commentId, VoteRequest request, String userEmail);

    void removeCommentVote(Long commentId, String userEmail);

    Page<MyCommentResponse> getMyComments(String email, Pageable pageable);
}
