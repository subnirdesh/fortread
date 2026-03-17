package com.fortread.backend.forts.service;

import com.fortread.backend.domain.fort.enums.FortStatus;
import com.fortread.backend.domain.fort.enums.FortType;
import com.fortread.backend.forts.dto.CreateFortRequest;
import com.fortread.backend.forts.dto.FortDetailResponse;
import com.fortread.backend.forts.dto.FortMemberResponse;
import com.fortread.backend.forts.dto.FortResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface FortService {
    // Fort CRUD
    FortResponse createFort(CreateFortRequest request, String userEmail);
    FortDetailResponse getFortDetails(String fortName, String userEmail);
    Page<FortResponse> getAllForts(FortStatus status, FortType type, Pageable pageable, String userEmail);
    Page<FortResponse> searchForts(String query, Pageable pageable, String userEmail);
    Page<FortResponse> getPopularForts(Pageable pageable, String userEmail);

    // Membership
    void joinFort(String fortName, String userEmail);
    void leaveFort(String fortName, String userEmail);
    Page<FortResponse> getUserJoinedForts(String userEmail, Pageable pageable);
    Page<FortMemberResponse> getFortMembers(String fortName, Pageable pageable);

    // Admin
    FortResponse approveFort(Long fortId, String adminEmail);
    FortResponse rejectFort(Long fortId, String reason, String adminEmail);
    Page<FortResponse> getPendingForts(Pageable pageable);
}
