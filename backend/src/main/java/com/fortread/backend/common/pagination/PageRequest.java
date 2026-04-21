package com.fortread.backend.common.pagination;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;
import org.springframework.web.bind.annotation.GetMapping;

@Getter
@Setter
@Builder
public class PageRequest {
    private int size=10;
    private int page=0;
    private String sortBy;



}
