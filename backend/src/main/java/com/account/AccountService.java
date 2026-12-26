package com.account;

import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.nio.charset.StandardCharsets;

@Service
@RequiredArgsConstructor
public class AccountService {
    private final AccountStore accounts;
    private final JdbcClient db;
    private final PasswordEncoder passwords;

    public record NewAccount(@NotBlank @Size(max = 50) String username,
                             @NotBlank @Size(max = 72) String password,
                             @NotNull @Pattern(regexp = "GIAO_VU|GIAO_VIEN|PHU_HUYNH") String role,
                             @Positive Long linkedId, @Size(max = 100) String fullName) {}

    @Transactional
    public AccountView create(NewAccount input) {
        boolean admin = "GIAO_VU".equals(input.role());
        if (admin != (input.linkedId() == null))
            throw new IllegalArgumentException("Hãy chọn hồ sơ tương ứng cho giáo viên hoặc phụ huynh");
        if (input.password().getBytes(StandardCharsets.UTF_8).length > 72)
            throw new IllegalArgumentException("Mật khẩu vượt quá 72 byte");
        long id = db.sql("""
                INSERT INTO taikhoan (username, password_hash, role, full_name)
                VALUES (?, ?, ?, ?) RETURNING id
                """).params(input.username().strip(), passwords.encode(input.password()), input.role(), input.fullName())
                .query(Long.class).single();
        if (!admin) {
            String table = "GIAO_VIEN".equals(input.role()) ? "giaovien" : "hocsinh";
            int linked = db.sql("UPDATE " + table + " SET taikhoan_id = ? WHERE id = ? AND taikhoan_id IS NULL")
                    .params(id, input.linkedId()).update();
            if (linked == 0) throw new IllegalStateException("Hồ sơ không tồn tại hoặc đã có tài khoản");
        }
        return accounts.get(id);
    }

    @Transactional
    public AccountView setActive(long id, boolean active) {
        if (!active && "GIAO_VU".equals(accounts.get(id).role())) {
            var activeAdminIds = db.sql("""
                    SELECT id FROM taikhoan WHERE role = 'GIAO_VU' AND is_active
                    ORDER BY id FOR UPDATE
                    """).query(Long.class).list();
            boolean hasOtherAdmin = activeAdminIds.stream().anyMatch(adminId -> adminId != id);
            if (!hasOtherAdmin)
                throw new IllegalStateException("Phải có ít nhất một tài khoản Giáo vụ đang hoạt động");
        }
        db.sql("UPDATE taikhoan SET is_active = ? WHERE id = ?").params(active, id).update();
        if (!active) db.sql("DELETE FROM auth_session WHERE taikhoan_id = ?").param(id).update();
        var updated = accounts.get(id);
        if (active && !updated.hasRequiredProfile())
            throw new IllegalStateException("Không thể mở khóa tài khoản khi hồ sơ liên kết đã bị xóa");
        return updated;
    }
}
