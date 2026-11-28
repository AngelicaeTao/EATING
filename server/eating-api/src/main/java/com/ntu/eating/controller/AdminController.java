package com.ntu.eating.controller;

import com.ntu.eating.common.ApiResponse;
import com.ntu.eating.common.PageResponse;
import com.ntu.eating.dto.ApiDtos.*;
import com.ntu.eating.service.CatalogService;
import com.ntu.eating.service.CheckinService;
import com.ntu.eating.service.ExcelImportService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@Validated
@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final CatalogService catalogService;
    private final CheckinService checkinService;
    private final ExcelImportService excelImportService;

    public AdminController(CatalogService catalogService, CheckinService checkinService,
                           ExcelImportService excelImportService) {
        this.catalogService = catalogService;
        this.checkinService = checkinService;
        this.excelImportService = excelImportService;
    }

    @PostMapping("/canteens")
    public ApiResponse<CanteenView> createCanteen(@Valid @RequestBody CanteenRequest request) {
        return ApiResponse.ok(catalogService.createCanteen(request));
    }

    @PutMapping("/canteens/{id}")
    public ApiResponse<CanteenView> updateCanteen(@PathVariable Long id, @Valid @RequestBody CanteenRequest request) {
        return ApiResponse.ok(catalogService.updateCanteen(id, request));
    }

    @DeleteMapping("/canteens/{id}")
    public ApiResponse<Void> deleteCanteen(@PathVariable Long id) {
        catalogService.deleteCanteen(id);
        return ApiResponse.ok();
    }

    @PostMapping("/dishes")
    public ApiResponse<DishView> createDish(@Valid @RequestBody DishRequest request) {
        return ApiResponse.ok(catalogService.createDish(null, request));
    }

    @PutMapping("/dishes/{id}")
    public ApiResponse<DishView> updateDish(@PathVariable Long id, @Valid @RequestBody DishRequest request) {
        return ApiResponse.ok(catalogService.updateDish(id, request));
    }

    @DeleteMapping("/dishes/{id}")
    public ApiResponse<Void> deleteDish(@PathVariable Long id) {
        catalogService.deleteDish(id);
        return ApiResponse.ok();
    }

    @PostMapping(value = "/dishes/import/preview", consumes = "multipart/form-data")
    public ApiResponse<ExcelImportService.ImportPreview> previewImport(@RequestParam("file") MultipartFile file) {
        return ApiResponse.ok(excelImportService.preview(file));
    }

    @PostMapping(value = "/dishes/import", consumes = "multipart/form-data")
    public ApiResponse<ExcelImportService.ImportResult> importDishes(
            @RequestParam("file") MultipartFile file,
            @RequestParam(name = "rows", required = false) List<Integer> rows) {
        return ApiResponse.ok(excelImportService.importRows(file, rows));
    }

    @GetMapping("/checkins")
    public ApiResponse<PageResponse<CheckinView>> checkins(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(checkinService.all(page, size));
    }

    @PutMapping("/checkins/{id}")
    public ApiResponse<CheckinView> updateCheckin(@PathVariable Long id, @Valid @RequestBody CheckinRequest request) {
        return ApiResponse.ok(checkinService.update(id, request));
    }

    @DeleteMapping("/checkins/{id}")
    public ApiResponse<Void> deleteCheckin(@PathVariable Long id) {
        checkinService.delete(id);
        return ApiResponse.ok();
    }

    @GetMapping("/posts")
    public ApiResponse<PageResponse<PostView>> posts(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(checkinService.posts(page, size));
    }

    @DeleteMapping("/posts/{id}")
    public ApiResponse<Void> deletePost(@PathVariable Long id) {
        checkinService.deletePost(id);
        return ApiResponse.ok();
    }
}
