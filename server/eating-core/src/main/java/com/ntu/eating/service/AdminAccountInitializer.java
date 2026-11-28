package com.ntu.eating.service;

import com.ntu.eating.entity.UserAccount;
import com.ntu.eating.entity.UserRole;
import com.ntu.eating.repository.UserAccountRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class AdminAccountInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminAccountInitializer.class);
    private final UserAccountRepository users;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Value("${eating.admin.username:admin}")
    private String username;
    @Value("${eating.admin.password:Admin123456}")
    private String password;
    @Value("${eating.admin.nickname:管理员}")
    private String nickname;

    public AdminAccountInitializer(UserAccountRepository users) {
        this.users = users;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        UserAccount admin = users.findByUsername(username).orElseGet(UserAccount::new);
        if (admin.getId() == null) {
            admin.setUsername(username);
            admin.setPasswordHash(passwordEncoder.encode(password));
            log.info("已初始化管理员账号：{}", username);
        }
        admin.setNickname(nickname);
        admin.setRole(UserRole.ADMIN);
        users.save(admin);
    }
}
