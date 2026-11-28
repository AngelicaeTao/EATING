package com.ntu.eating.controller;

import com.ntu.eating.common.ApiResponse;
import com.ntu.eating.dto.ApiDtos.SchoolStats;
import com.ntu.eating.service.StatsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/school")
public class SchoolStatsController {
    private final StatsService statsService;

    public SchoolStatsController(StatsService statsService) {
        this.statsService = statsService;
    }

    @GetMapping("/stats")
    public ApiResponse<SchoolStats> stats() {
        return ApiResponse.ok(statsService.schoolStats());
    }
}
