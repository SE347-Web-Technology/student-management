package com.account;

import com.config.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
@RequiredArgsConstructor
public class AccountStore {
    private final JdbcClient db;
    private static final String VIEW = """
        SELECT a.id, a.username, a.role, a.is_active,
               coalesce(t.ho_ten, s.ho_ten, a.full_name, a.username) AS full_name,
               coalesce(t.id, s.id) AS linked_id
        FROM taikhoan a
        LEFT JOIN giaovien t ON t.taikhoan_id = a.id AND a.role = 'GIAO_VIEN'
        LEFT JOIN hocsinh s ON s.taikhoan_id = a.id AND a.role = 'PHU_HUYNH'
        """;

    public AccountView get(long id) {
        return db.sql(VIEW + " WHERE a.id = ?").param(id).query(AccountView.class).optional()
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));
    }

    public List<AccountView> all() {
        return db.sql(VIEW + " ORDER BY a.id").query(AccountView.class).list();
    }

    public Optional<AccountView> activeSession(UUID session, long id) {
        return db.sql(VIEW + """
                JOIN auth_session sess ON sess.taikhoan_id = a.id
                WHERE sess.id = ? AND a.id = ? AND a.is_active AND sess.expires_at > current_timestamp
                """).params(session, id).query(AccountView.class).optional()
                .filter(AccountView::hasRequiredProfile);
    }
}
