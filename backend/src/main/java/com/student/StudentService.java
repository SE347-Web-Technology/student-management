package com.student;

import com.account.AccountService;
import com.catalog.QuyDinh;
import com.catalog.QuyDinhRepository;
import com.config.NotFoundException;
import com.security.SchoolAccess;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class StudentService {
    private final JdbcClient db;
    private final QuyDinhRepository rules;
    private final SchoolAccess access;
    private final AccountService accounts;

    public record Profile(long id, String hoTen, LocalDate ngaySinh, String gioiTinh, String diaChi,
                          String tenPhuHuynh, String quanHePhuHuynh, String sdtPhuHuynh, String email,
                          Long lopId, String tenLop, Long taikhoanId) {}

    public record Input(@NotBlank @Size(max = 100) String hoTen, @NotNull @Past LocalDate ngaySinh,
                        @Pattern(regexp = "NAM|NU|KHAC") String gioiTinh, @Size(max = 255) String diaChi,
                        @Size(max = 100) String tenPhuHuynh, @Size(max = 50) String quanHePhuHuynh,
                        @Size(max = 15) String sdtPhuHuynh, @Email @Size(max = 150) String email,
                        @Positive Long lopId) {}

    private static final String VIEW = """
            SELECT s.*, coalesce(l.ten_lop, 'Chưa xếp lớp') AS ten_lop
            FROM hocsinh s LEFT JOIN lop l ON l.id = s.lop_id
            """;

    public List<Profile> list(String keyword, Long lopId) {
        String sql = VIEW + """
                WHERE (strpos(lower(s.ho_ten), lower(:keyword)) > 0
                    OR strpos(lower(coalesce(l.ten_lop, 'Chưa xếp lớp')), lower(:keyword)) > 0
                    OR strpos(cast(s.id as varchar), :keyword) > 0)
                """;
        boolean teacher = access.user().isTeacher();
        if (teacher) sql += " AND s.lop_id IN (:classes)";
        if (lopId != null) sql += " AND s.lop_id = :lop";
        var query = db.sql(sql + " ORDER BY s.id").param("keyword", keyword.strip());
        if (teacher) {
            List<Long> classes = access.teacherClasses();
            if (classes.isEmpty()) return List.of();
            query.param("classes", classes);
        }
        if (lopId != null) query.param("lop", lopId);
        return query.query(Profile.class).list();
    }

    public Profile get(long id) {
        access.requireStudent(id);
        return find(id, false);
    }

    private Profile find(long id, boolean lock) {
        return db.sql(VIEW + " WHERE s.id = ?" + (lock ? " FOR UPDATE OF s" : ""))
                .param(id).query(Profile.class).optional().orElseThrow(() -> new NotFoundException("Không tìm thấy học sinh"));
    }

    @Transactional
    public Profile save(Long id, Input input) {
        Profile previous = id == null ? null : find(id, true);
        if (previous == null || !input.ngaySinh().equals(previous.ngaySinh())) {
            int age = LocalDate.now().getYear() - input.ngaySinh().getYear();
            int min = rule("tuoiToiThieu", 15);
            int max = rule("tuoiToiDa", 20);
            if (age < min || age > max)
                throw new IllegalArgumentException("Tuổi tiếp nhận học sinh phải từ " + min + " đến " + max);
        }
        if (input.lopId() != null && (previous == null || !Objects.equals(input.lopId(), previous.lopId()))) {
            db.sql("SELECT id FROM lop WHERE id = ? FOR UPDATE").param(input.lopId()).query(Long.class)
                    .optional().orElseThrow(() -> new NotFoundException("Không tìm thấy lớp"));
            long size = db.sql("SELECT count(*) FROM hocsinh WHERE lop_id = ?").param(input.lopId()).query(Long.class).single();
            if (size >= rule("siSoToiDa", 40)) throw new IllegalStateException("Lớp đã đủ sĩ số");
        }
        String sql = id == null ? """
                INSERT INTO hocsinh (ho_ten, ngay_sinh, gioi_tinh, dia_chi, ten_phu_huynh, quan_he_phu_huynh,
                                     sdt_phu_huynh, email, lop_id)
                VALUES (:name, :dob, :gender, :address, :parent, :relation, :phone, :email, :classId) RETURNING id
                """ : """
                UPDATE hocsinh SET ho_ten=:name, ngay_sinh=:dob, gioi_tinh=:gender, dia_chi=:address,
                    ten_phu_huynh=:parent, quan_he_phu_huynh=:relation, sdt_phu_huynh=:phone,
                    email=:email, lop_id=:classId WHERE id=:id RETURNING id
                """;
        var query = db.sql(sql).param("name", input.hoTen().strip()).param("dob", input.ngaySinh())
                .param("gender", input.gioiTinh()).param("address", input.diaChi()).param("parent", input.tenPhuHuynh())
                .param("relation", input.quanHePhuHuynh()).param("phone", input.sdtPhuHuynh())
                .param("email", input.email()).param("classId", input.lopId());
        if (id != null) query.param("id", id);
        return find(query.query(Long.class).single(), false);
    }

    private int rule(String name, int fallback) {
        return rules.findById(name).map(QuyDinh::getGiaTri).map(Integer::parseInt).orElse(fallback);
    }

    @Transactional
    public void delete(long id) {
        Profile student = find(id, true);
        db.sql("DELETE FROM hocsinh WHERE id = ?").param(id).update();
        if (student.taikhoanId() != null) accounts.setActive(student.taikhoanId(), false);
    }
}
