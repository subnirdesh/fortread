package com.fortread.backend.domain.user.service;

import com.fortread.backend.domain.user.dto.UserProfileDto;

public interface UserProfileService {
    UserProfileDto.Response getProfile(String email);
    UserProfileDto.Response updateProfile(String email, UserProfileDto.UpdateRequest request);
}