package com.fortread.backend.common.exception;

import com.fortread.backend.common.dto.ApiResponse;
import com.fortread.backend.common.dto.ValidationError;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.List;

/**
 * GlobalExceptionHandler - Centralized error handling for ALL controllers
 */


@RestControllerAdvice
public class GlobalExceptionHandler{


    /**
     *
     * Handle ALL business logic errors
     *
     * @param ex the ApiException Class
     * @return  unified  Response Entity wrapped with ApiResponse + error details
     */
    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiResponse<Object>>  handleApiException(ApiException ex){

        ApiResponse<Object> response=ApiResponse.error(
                ex.getMessage(),
                ex.getStatus().value()

        );

        return ResponseEntity
                .status(ex.getStatus())
                .body(response);
    }


    /**
     *
     * @param ex
     * @return
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<List<ValidationError>>>   handleValidationErrors(
            MethodArgumentNotValidException ex){

        List<ValidationError> errors =ex.getBindingResult()
                .getAllErrors()
                .stream()
                .map(error -> {
                            FieldError fieldError = (FieldError) error;
                            return new ValidationError(
                                    fieldError.getField(),
                                    fieldError.getDefaultMessage(),
                                    fieldError.getRejectedValue()
                            );
                })
                .toList();

        ApiResponse<List<ValidationError>> response = ApiResponse.error(
                "Validation Failed",
                HttpStatus.BAD_REQUEST.value(),
                errors
        );

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(response);

    }


    @ExceptionHandler(Exception.class)
    @Order(Ordered.LOWEST_PRECEDENCE)
    public ResponseEntity<ApiResponse<Object>> handleGenericException(Exception ex) {
        // Log the exception so you know what's happening
        System.err.println("Unhandled exception: " + ex.getClass().getName());
        ex.printStackTrace();

        ApiResponse<Object> response = ApiResponse.error(
                "An unexpected error occurred",
                HttpStatus.INTERNAL_SERVER_ERROR.value()
        );

        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(response);
    }













}
