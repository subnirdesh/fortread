package com.fortread.backend.forts.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FortDetailResponse {
    private FortResponse fort;
    private List<String> rules;
    private List<FortMemberResponse> moderators;
    private Integer onlineMembersCount;

}
