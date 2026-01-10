package com.fortread.backend.common.pagination;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.domain.jaxb.SpringDataJaxb;

public class PageUtils {

    private PageUtils(){

    }

    /**
     * Converts our PageRequestDto to Spring Pageable
     */
    public static Pageable toPageable(PageRequest request) {
        if (request.getSortBy() == null) {
            return org.springframework.data.domain.PageRequest.of(request.getPage(), request.getSize());
        }

        return org.springframework.data.domain.PageRequest.of(
                request.getPage(),
                request.getSize(),
                Sort.by(request.getSortBy())
        );
    }



    /**
     * Converts Spring Page<T> to API-friendly PageResponseDto<T>
     */
    public static <T> PageResponse<T> toPageResponse(Page<T> page){

    return PageResponse.<T>builder()
            .items(page.getContent())
            .page(page.getNumber())
            .size(page.getSize())
            .totalElements(page.getTotalElements())
            .totalPages(page.getTotalPages())
            .last(page.isLast())
            .build();
    }
}
