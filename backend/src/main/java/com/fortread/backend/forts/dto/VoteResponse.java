package com.fortread.backend.forts.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VoteResponse {
    private Integer upvoteCount;
    private Integer downvoteCount;
    private String userVote; // current user's vote after the action
}