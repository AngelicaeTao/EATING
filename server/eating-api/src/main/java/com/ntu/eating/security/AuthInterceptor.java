package com.ntu.eating.security;

import com.ntu.eating.common.BusinessException;
import com.ntu.eating.entity.UserRole;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class AuthInterceptor implements HandlerInterceptor {
    public static final String USER_ID = "authUserId";
    public static final String USER_ROLE = "authUserRole";
    private final JwtService jwtService;

    public AuthInterceptor(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if ("OPTIONS".equals(request.getMethod())) return true;
        String path = request.getRequestURI();
        String header = request.getHeader("Authorization");
        String token = header != null && header.startsWith("Bearer ") ? header.substring(7) : null;
        boolean required = requiresAuthentication(request.getMethod(), path);
        if (token == null || token.isBlank()) {
            if (required) throw BusinessException.unauthorized("请先登录");
            return true;
        }
        JwtService.TokenPayload payload = jwtService.verify(token);
        request.setAttribute(USER_ID, payload.userId());
        request.setAttribute(USER_ROLE, payload.role());
        if (path.startsWith("/api/admin/") && payload.role() != UserRole.ADMIN) {
            throw BusinessException.forbidden("仅管理员可执行此操作");
        }
        return true;
    }

    private boolean requiresAuthentication(String method, String path) {
        if (path.startsWith("/api/admin/")) return true;
        if (path.equals("/api/auth/me") || path.startsWith("/api/checkins/mine")) return true;
        if (path.equals("/api/auth/login") || path.equals("/api/auth/register")) return false;
        return !"GET".equals(method);
    }

    public static Long currentUserId(HttpServletRequest request) {
        Object userId = request.getAttribute(USER_ID);
        if (userId == null) throw BusinessException.unauthorized("请先登录");
        return (Long) userId;
    }
}
