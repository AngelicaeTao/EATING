package com.ntu.eating.controller;

import com.ntu.eating.common.ApiResponse;
import com.ntu.eating.dto.ApiDtos.*;
import com.ntu.eating.service.StatsService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@Validated
@RestController
@RequestMapping("/api/stats")
public class StatsController {
    private final StatsService statsService;

    public StatsController(StatsService statsService) {
        this.statsService = statsService;
    }

    @GetMapping("/summary")
    public ApiResponse<Summary> summary() {
        return ApiResponse.ok(statsService.summary());
    }

    @GetMapping("/checkin-trend")
    public ApiResponse<List<TrendPoint>> trend(@RequestParam(defaultValue = "30") @Min(1) @Max(90) int days) {
        return ApiResponse.ok(statsService.trend(days));
    }

    @GetMapping("/taste-preferences")
    public ApiResponse<List<TastePoint>> tastePreferences() {
        return ApiResponse.ok(statsService.tastePreferences());
    }

    @GetMapping("/canteen-popularity")
    public ApiResponse<List<CanteenPoint>> canteenPopularity() {
        return ApiResponse.ok(statsService.canteenPopularity());
    }

    @GetMapping("/mealtime-heat")
    public ApiResponse<List<HeatPoint>> mealtimeHeat() {
        return ApiResponse.ok(statsService.mealtimeHeat());
    }
}
