package com.teacher;

import com.account.AccountService;
import com.config.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TeacherService {
    private final JdbcClient db;
    private final AccountService accounts;

    public record Profile(long id, String hoTen, Long taikhoanId, String username) {}
    private static final String VIEW = """
            SELECT t.id, t.ho_ten, t.taikhoan_id, a.username
            FROM giaovien t LEFT JOIN taikhoan a ON a.id = t.taikhoan_id
            """;

    public List<Profile> list(String keyword) {
        return db.sql(VIEW + """
                WHERE strpos(lower(t.ho_ten), lower(:q)) > 0 OR strpos(lower(a.username), lower(:q)) > 0
                    OR strpos(cast(t.id as varchar), :q) > 0 ORDER BY t.id
                """).param("q", keyword.strip()).query(Profile.class).list();
    }

    public Profile get(long id) {
        return db.sql(VIEW + " WHERE t.id = ?").param(id).query(Profile.class).optional()
                .orElseThrow(() -> new NotFoundException("Không tìm thấy giáo viên"));
    }

    @Transactional
    public Profile create(String name) {
        long id = db.sql("INSERT INTO giaovien (ho_ten) VALUES (?) RETURNING id").param(name.strip()).query(Long.class).single();
        return get(id);
    }

    @Transactional
    public Profile update(long id, String name) {
        if (db.sql("UPDATE giaovien SET ho_ten = ? WHERE id = ?").params(name.strip(), id).update() == 0)
            throw new NotFoundException("Không tìm thấy giáo viên");
        return get(id);
    }

    @Transactional
    public void delete(long id) {
        var teacher = db.sql("DELETE FROM giaovien WHERE id = ? RETURNING id, ho_ten, taikhoan_id, cast(null as varchar) AS username")
                .param(id).query(Profile.class).optional().orElseThrow(() -> new NotFoundException("Không tìm thấy giáo viên"));
        if (teacher.taikhoanId() != null) accounts.setActive(teacher.taikhoanId(), false);
    }
}
