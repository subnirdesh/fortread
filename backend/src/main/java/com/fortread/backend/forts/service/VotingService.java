package com.fortread.backend.forts.service;

import com.fortread.backend.forts.dto.VoteRequest;
import com.fortread.backend.forts.dto.VoteResponse;

public interface VotingService {

    VoteResponse votePost(Long postId, VoteRequest request, String userEmail);

    VoteResponse removePostVote(Long postId, String userEmail);
}
