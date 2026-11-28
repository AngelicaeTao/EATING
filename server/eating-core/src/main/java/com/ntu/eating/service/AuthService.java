package com.ntu.eating.service;

import com.ntu.eating.common.BusinessException;
import com.ntu.eating.dto.ApiDtos.*;
import com.ntu.eating.entity.UserAccount;
import com.ntu.eating.repository.UserAccountRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserAccountRepository users;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public AuthService(UserAccountRepository users) {
        this.users = users;
    }

    @Transactional
    public UserView register(RegisterRequest request) {
        String username = request.username().trim();
        if (users.existsByUsername(username)) throw BusinessException.conflict("用户名已存在");
        UserAccount user = new UserAccount();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setNickname(request.nickname() == null || request.nickname().isBlank()
                ? username : request.nickname().trim());
        return UserView.from(users.save(user));
    }

    @Transactional(readOnly = true)
    public UserAccount login(LoginRequest request) {
        UserAccount user = users.findByUsername(request.username().trim())
                .orElseThrow(() -> BusinessException.unauthorized("用户名或密码错误"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw BusinessException.unauthorized("用户名或密码错误");
        }
        return user;
    }

    @Transactional(readOnly = true)
    public UserAccount getRequired(Long userId) {
        return users.findById(userId).orElseThrow(() -> BusinessException.unauthorized("用户不存在或已失效"));
    }

    @Transactional
    public UserView updateProfile(Long userId, UpdateProfileRequest request) {
        UserAccount user = getRequired(userId);
        user.setNickname(request.nickname().trim());
        return UserView.from(users.save(user));
    }
}
