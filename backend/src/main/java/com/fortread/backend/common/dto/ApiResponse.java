package com.fortread.backend.common.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Getter;
import org.hibernate.query.Page;

import java.time.LocalDateTime;

/**
 * ApiResponse - Unified response wrapper for ALL API responses
 */

@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {

    private final boolean success;
    private final Integer status;
    private final String message;
    private final T data;
    private final Object errors;  // validation errors or others
    private final String path;     // optional: exception path
    @Builder.Default
    private final LocalDateTime timestamp = LocalDateTime.now();



    /** Success response with data */
    public static <T> ApiResponse<T> success(T data, String message) {
        return ApiResponse.<T>builder()
                .success(true)
                .status(200)
                .message(message)
                .data(data)
                .build();
    }

    /** Success response without data */
    public static <T> ApiResponse<T> success(String message) {
        return ApiResponse.<T>builder()
                .success(true)
                .status(200)
                .message(message)
                .build();
    }

    /** Success response with data and custom status */
    public static <T> ApiResponse<T> success(T data, String message, int status) {
        return ApiResponse.<T>builder()
                .success(true)
                .status(status)
                .message(message)
                .data(data)
                .build();
    }



    /** Error response with message only */
    public static <T> ApiResponse<T> error(String message, int status) {
        return ApiResponse.<T>builder()
                .success(false)
                .status(status)
                .message(message)
                .build();
    }

    /** Error response with message and path */
    public static <T> ApiResponse<T> error(String message, int status, String path) {
        return ApiResponse.<T>builder()
                .success(false)
                .status(status)
                .message(message)
                .path(path)
                .build();
    }

    /** Error response with message and errors object */
    public static <T> ApiResponse<T> error(String message, int status, Object errors) {
        return ApiResponse.<T>builder()
                .success(false)
                .status(status)
                .message(message)
                .errors(errors)
                .build();
    }

    /** Error response with message, errors, and path */
    public static <T> ApiResponse<T> error(String message, int status, Object errors, String path) {
        return ApiResponse.<T>builder()
                .success(false)
                .status(status)
                .message(message)
                .errors(errors)
                .path(path)
                .build();
    }
}
