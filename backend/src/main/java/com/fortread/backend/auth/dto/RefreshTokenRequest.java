package com.fortread.backend.auth.dto;

import lombok.Data;
import lombok.Getter;
import lombok.Setter;

@Data
@Setter
@Getter
public class RefreshTokenRequest{
    String refreshToken;
}