package com.fortread.backend.admin.service;

import java.util.Map;

public interface PlatformStatService {
    Map<String, Object> getStats(int days);
}
