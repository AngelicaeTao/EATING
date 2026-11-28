package com.ntu.eating.controller;

import com.ntu.eating.common.ApiResponse;
import com.ntu.eating.common.PageResponse;
import com.ntu.eating.dto.ApiDtos.*;
import com.ntu.eating.security.AuthInterceptor;
import com.ntu.eating.service.CheckinService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@Validated
@RestController
@RequestMapping("/api")
public class CheckinController {
    private final CheckinService checkinService;

    public CheckinController(CheckinService checkinService) {
        this.checkinService = checkinService;
    }

    @PostMapping("/checkins")
    public ApiResponse<CheckinView> create(HttpServletRequest servletRequest,
                                           @Valid @RequestBody CheckinRequest request) {
        return ApiResponse.ok(checkinService.create(AuthInterceptor.currentUserId(servletRequest), request));
    }

    @GetMapping("/checkins/mine")
    public ApiResponse<PageResponse<CheckinView>> mine(
            HttpServletRequest request,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(checkinService.mine(AuthInterceptor.currentUserId(request), page, size));
    }

    @GetMapping("/checkins/mine/summary")
    public ApiResponse<PersonalSummary> mineSummary(HttpServletRequest request) {
        return ApiResponse.ok(checkinService.mineSummary(AuthInterceptor.currentUserId(request)));
    }

    @PostMapping("/checkins/{id}/post")
    public ApiResponse<CheckinView> share(HttpServletRequest servletRequest, @PathVariable Long id) {
        return ApiResponse.ok(checkinService.share(AuthInterceptor.currentUserId(servletRequest), id));
    }

    @DeleteMapping("/checkins/{id}")
    public ApiResponse<Void> deleteMine(HttpServletRequest request, @PathVariable Long id) {
        checkinService.deleteMine(AuthInterceptor.currentUserId(request), id);
        return ApiResponse.ok();
    }

    @DeleteMapping("/posts/{id}")
    public ApiResponse<Void> deleteMyPost(HttpServletRequest request, @PathVariable Long id) {
        checkinService.deleteMyPost(AuthInterceptor.currentUserId(request), id);
        return ApiResponse.ok();
    }

    @GetMapping("/posts")
    public ApiResponse<PageResponse<PostView>> posts(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(checkinService.posts(page, size));
    }
}
