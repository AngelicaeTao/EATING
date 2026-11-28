package com.ntu.eating.controller;

import com.ntu.eating.common.ApiResponse;
import com.ntu.eating.common.BusinessException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/uploads")
public class UploadController {
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "gif");
    private final Path uploadRoot;

    public UploadController(@Value("${eating.upload-dir}") String uploadDir) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @PostMapping(value = "/photos", consumes = "multipart/form-data")
    public ApiResponse<Map<String, String>> upload(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) throw BusinessException.badRequest("请选择图片");
        String originalName = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        String extension = originalName.contains(".")
                ? originalName.substring(originalName.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT) : "";
        if (!ALLOWED_EXTENSIONS.contains(extension)) throw BusinessException.badRequest("仅支持 JPG、PNG、WebP、GIF 图片");
        String datePath = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy/MM/dd"));
        String filename = UUID.randomUUID() + "." + extension;
        try {
            Path directory = uploadRoot.resolve(datePath).normalize();
            if (!directory.startsWith(uploadRoot)) throw BusinessException.badRequest("非法文件路径");
            Files.createDirectories(directory);
            Files.copy(file.getInputStream(), directory.resolve(filename));
        } catch (IOException exception) {
            throw new BusinessException(500, "图片保存失败");
        }
        return ApiResponse.ok(Map.of("url", "/uploads/" + datePath + "/" + filename));
    }
}
