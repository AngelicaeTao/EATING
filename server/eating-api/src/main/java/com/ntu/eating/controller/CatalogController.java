package com.ntu.eating.controller;

import com.ntu.eating.common.ApiResponse;
import com.ntu.eating.common.PageResponse;
import com.ntu.eating.dto.ApiDtos.*;
import com.ntu.eating.security.AuthInterceptor;
import com.ntu.eating.service.CatalogService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@Validated
@RestController
@RequestMapping("/api")
public class CatalogController {
    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/canteens")
    public ApiResponse<List<CanteenView>> canteens() {
        return ApiResponse.ok(catalogService.listCanteens());
    }

    @GetMapping("/dishes")
    public ApiResponse<PageResponse<DishView>> dishes(
            @RequestParam(required = false) Long canteenId,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "50") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(catalogService.searchDishes(canteenId, keyword, page, size));
    }

    @PostMapping("/dishes")
    public ApiResponse<DishView> createDish(HttpServletRequest servletRequest,
                                            @Valid @RequestBody DishRequest request) {
        return ApiResponse.ok(catalogService.createDish(AuthInterceptor.currentUserId(servletRequest), request));
    }
}
