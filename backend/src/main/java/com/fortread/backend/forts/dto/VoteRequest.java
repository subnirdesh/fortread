package com.fortread.backend.forts.dto;

import com.fortread.backend.domain.fort.enums.VoteType;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VoteRequest {

    @NotNull(message = "Vote type is required")
    private VoteType voteType; // UPVOTE or DOWNVOTE
}
