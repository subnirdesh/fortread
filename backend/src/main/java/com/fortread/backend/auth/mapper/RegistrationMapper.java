package com.fortread.backend.auth.mapper;

import com.fortread.backend.domain.user.entity.User;
import com.fortread.backend.auth.dto.RegistrationRequest;
import com.fortread.backend.auth.dto.RegistrationResponse;
import org.mapstruct.InjectionStrategy;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(
        componentModel = "spring",
        injectionStrategy = InjectionStrategy.CONSTRUCTOR,
        unmappedTargetPolicy = ReportingPolicy.WARN
)
public interface RegistrationMapper {

    @Mapping(target = "id",ignore = true)
    @Mapping(target="password",source = "encodedPassword")
    @Mapping(target = "role",constant = "USER")
    @Mapping(target = "enabled",constant = "false")
    @Mapping(target = "accountLocked",constant = "false")
    @Mapping(target="createdAt",ignore = true)
    @Mapping(target="updatedAt",ignore = true)
    @Mapping(target="lastLogin",ignore = true)
    User toEntity(RegistrationRequest request, String encodedPassword);

    @Mapping(target = "userId", source = "id")
    @Mapping(target = "userName", source = "userName")
    @Mapping(target = "registeredAt", source = "createdAt")
    @Mapping(target = "emailVerificationSent",ignore = true)
    RegistrationResponse toResponse(User user);



}
