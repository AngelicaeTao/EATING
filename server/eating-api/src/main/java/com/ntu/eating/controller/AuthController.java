package com.ntu.eating.controller;

import com.ntu.eating.common.ApiResponse;
import com.ntu.eating.dto.ApiDtos.*;
import com.ntu.eating.entity.UserAccount;
import com.ntu.eating.security.AuthInterceptor;
import com.ntu.eating.security.JwtService;
import com.ntu.eating.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;
    private final JwtService jwtService;

    public AuthController(AuthService authService, JwtService jwtService) {
        this.authService = authService;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ApiResponse<UserView> register(@Valid @RequestBody RegisterRequest request) {
        return ApiResponse.ok(authService.register(request));
    }

    @PostMapping("/login")
    public ApiResponse<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        UserAccount user = authService.login(request);
        return ApiResponse.ok(new AuthResponse(jwtService.createToken(user), UserView.from(user)));
    }

    @GetMapping("/me")
    public ApiResponse<UserView> me(HttpServletRequest request) {
        Long userId = AuthInterceptor.currentUserId(request);
        return ApiResponse.ok(UserView.from(authService.getRequired(userId)));
    }

    @PutMapping("/me")
    public ApiResponse<UserView> updateMe(HttpServletRequest request, @Valid @RequestBody UpdateProfileRequest body) {
        return ApiResponse.ok(authService.updateProfile(AuthInterceptor.currentUserId(request), body));
    }

    public record AuthResponse(String token, UserView user) {}
}
