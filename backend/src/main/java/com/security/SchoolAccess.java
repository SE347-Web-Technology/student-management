package com.security;

import com.account.AccountView;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import java.util.List;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class SchoolAccess {
    private final JdbcClient db;

    public AccountView user() {
        var session = (SchoolSession) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return session.user();
    }

    public List<Long> teacherClasses() {
        Long teacher = user().linkedId();
        return db.sql("SELECT lop_id FROM phancong WHERE giaovien_id = ? UNION SELECT id FROM lop WHERE gvcn_id = ?")
                .params(teacher, teacher).query(Long.class).list();
    }

    Set<Long> teacherStudents() {
        var classes = teacherClasses();
        if (classes.isEmpty()) return Set.of();
        return Set.copyOf(db.sql("SELECT id FROM hocsinh WHERE lop_id IN (:classes)")
                .param("classes", classes).query(Long.class).list());
    }

    record Assignment(Long lopId, Long monhocId, Integer hocky) {}

    Set<Assignment> teacherAssignments() {
        return Set.copyOf(db.sql("SELECT lop_id, monhoc_id, hocky FROM phancong WHERE giaovien_id = ?")
                .param(user().linkedId()).query(Assignment.class).list());
    }

    public void requireStudent(long student) {
        var account = user();
        if (account.isParent() && !Long.valueOf(student).equals(account.linkedId())) throw denied();
        if (account.isTeacher() && !db.sql("""
                SELECT EXISTS (SELECT 1 FROM hocsinh s JOIN lop l ON l.id = s.lop_id WHERE s.id = ?
                    AND (l.gvcn_id = ? OR EXISTS (SELECT 1 FROM phancong p WHERE p.lop_id = l.id AND p.giaovien_id = ?)))
                """).params(student, account.linkedId(), account.linkedId()).query(Boolean.class).single()) throw denied();
    }

    public void requireAssignment(long assignment) {
        var account = user();
        if (account.isTeacher() && !db.sql("SELECT EXISTS (SELECT 1 FROM phancong WHERE id = ? AND giaovien_id = ?)")
                .params(assignment, account.linkedId()).query(Boolean.class).single()) throw denied();
    }

    public void requireStudentInAssignment(long assignment, long student) {
        requireAssignment(assignment);
        if (!db.sql("SELECT EXISTS (SELECT 1 FROM phancong p JOIN hocsinh s ON s.lop_id = p.lop_id WHERE p.id = ? AND s.id = ?)")
                .params(assignment, student).query(Boolean.class).single())
            throw new IllegalArgumentException("Học sinh không thuộc lớp của phân công");
    }

    public AccessDeniedException denied() {
        return new AccessDeniedException("Bạn không có quyền truy cập dữ liệu này");
    }
}
