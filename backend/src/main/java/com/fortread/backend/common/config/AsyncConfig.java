package com.fortread.backend.common.config;


import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * Enables @Async so RecommendationStatsService.record() runs in a
 * background thread and never adds latency to recommendation responses.
 */

@Configuration
@EnableAsync
public class AsyncConfig {
    // Spring Boot auto-configures a SimpleAsyncTaskExecutor by default.
    // That's sufficient for low-volume stat recording.
}

