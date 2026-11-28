package com.ntu.eating.security;

import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.ntu.eating.common.BusinessException;
import com.ntu.eating.entity.UserAccount;
import com.ntu.eating.entity.UserRole;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class JwtService {
    private final Algorithm algorithm;
    private final long expirationDays;

    public JwtService(@Value("${eating.jwt.secret}") String secret,
                      @Value("${eating.jwt.expiration-days:7}") long expirationDays) {
        this.algorithm = Algorithm.HMAC256(secret);
        this.expirationDays = expirationDays;
    }

    public String createToken(UserAccount user) {
        return JWT.create()
                .withSubject(user.getId().toString())
                .withClaim("role", user.getRole().name())
                .withIssuedAt(Instant.now())
                .withExpiresAt(Instant.now().plus(expirationDays, ChronoUnit.DAYS))
                .sign(algorithm);
    }

    public TokenPayload verify(String token) {
        try {
            DecodedJWT jwt = JWT.require(algorithm).build().verify(token);
            return new TokenPayload(Long.parseLong(jwt.getSubject()), UserRole.valueOf(jwt.getClaim("role").asString()));
        } catch (Exception exception) {
            throw BusinessException.unauthorized("登录状态无效或已过期");
        }
    }

    public record TokenPayload(Long userId, UserRole role) {}
}
