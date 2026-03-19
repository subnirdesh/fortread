package com.fortread.backend.forts.service;

import com.fortread.backend.forts.dto.CommentResponse;
import com.fortread.backend.forts.dto.CreateCommentRequest;
import com.fortread.backend.forts.dto.UpdateCommentRequest;
import com.fortread.backend.forts.dto.VoteRequest;

import java.util.List;

public interface CommentService {
    CommentResponse createComment(Long postId, CreateCommentRequest request, String userEmail);

    List<CommentResponse> getPostComments(Long postId, String userEmail);

    CommentResponse updateComment(Long commentId, UpdateCommentRequest request, String userEmail);

    void deleteComment(Long commentId, String userEmail);

    void voteComment(Long commentId, VoteRequest request, String userEmail);

    void removeCommentVote(Long commentId, String userEmail);
}
