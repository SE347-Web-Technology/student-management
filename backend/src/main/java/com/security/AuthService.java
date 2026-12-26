package com.security;

import com.account.AccountStore;
import com.account.AccountView;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.sql.Timestamp;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {
    public static final String ISSUER = "student-management";
    private final JdbcClient db;
    private final AccountStore accounts;
    private final PasswordEncoder passwords;
    private final JwtEncoder encoder;

    record Credential(long id, String passwordHash) {}
    public record LoginResult(String token, AccountView user) {}

    @Transactional
    public LoginResult login(String username, String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) throw invalid();
        Credential credential = db.sql("""
                SELECT id, password_hash FROM taikhoan
                WHERE lower(username) = lower(?) AND is_active FOR UPDATE
                """).param(username.strip()).query(Credential.class).optional().orElseThrow(this::invalid);
        if (!passwords.matches(password, credential.passwordHash())) throw invalid();
        AccountView user = accounts.get(credential.id());
        if (!user.hasRequiredProfile()) throw invalid();

        Instant now = Instant.now();
        Instant expiry = now.plus(Duration.ofHours(2));
        UUID session = UUID.randomUUID();
        db.sql("DELETE FROM auth_session WHERE expires_at <= current_timestamp").update();
        db.sql("INSERT INTO auth_session (id, taikhoan_id, expires_at) VALUES (?, ?, ?)")
                .params(session, user.id(), Timestamp.from(expiry)).update();
        JwtClaimsSet claims = JwtClaimsSet.builder().issuer(ISSUER).subject(Long.toString(user.id()))
                .id(session.toString()).issuedAt(now).expiresAt(expiry).build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        return new LoginResult(encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue(), user);
    }

    private BadCredentialsException invalid() {
        return new BadCredentialsException("Tên đăng nhập, mật khẩu hoặc trạng thái tài khoản không hợp lệ");
    }

    public void logout(SchoolSession session) {
        db.sql("DELETE FROM auth_session WHERE id = ? AND taikhoan_id = ?")
                .params(session.sessionId(), session.user().id()).update();
    }
}
