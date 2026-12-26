package com.security;

import com.discipline.KyLuat;
import lombok.RequiredArgsConstructor;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.springframework.stereotype.Component;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

@Aspect
@Component
@RequiredArgsConstructor
public class SchoolAuthorization {
    private final SchoolAccess access;

    @Before("""
            (execution(* com.grade.GradeService.getByStudent(..)) ||
             execution(* com.attendance.AttendanceService.getByStudent(..))) && args(student,..)
            """)
    public void checkStudent(Long student) {
        access.requireStudent(student);
    }

    @Before("execution(* com.attendance.AttendanceService.getAttendance(..)) && args(assignment,..)")
    public void checkAssignment(Long assignment) {
        access.requireAssignment(assignment);
    }

    @Before("""
            (execution(* com.grade.GradeService.saveBatch(..)) ||
             execution(* com.attendance.AttendanceService.saveBatch(..))) && args(rows)
            """)
    public void checkAssignments(List<Map<String, Object>> rows) {
        for (var row : rows) {
            if (row == null) throw new IllegalArgumentException("Thiếu thông tin phân công");
            long assignment = Long.parseLong(String.valueOf(row.get("phancongId")));
            long student = Long.parseLong(String.valueOf(row.get("hocsinhId")));
            access.requireStudentInAssignment(assignment, student);
        }
    }

    @Before("execution(* com.discipline.DisciplineService.create(..)) && args(record)")
    public void identifyAuthor(KyLuat record) {
        if (record.getHocsinhId() == null || record.getId() != null)
            throw new IllegalArgumentException("Hồ sơ học sinh không hợp lệ");
        access.requireStudent(record.getHocsinhId());
        record.setNguoiGhinhanId(access.user().id());
        record.setNguoiXacnhanId(null);
    }

    @Around("execution(* com.discipline.DisciplineService.getDisciplines(..))")
    public Object visibleStudents(ProceedingJoinPoint call) throws Throwable {
        var user = access.user();
        var args = call.getArgs();
        Long student = (Long) args[0];
        if (student != null) access.requireStudent(student);
        else if (user.isParent()) args[0] = user.linkedId();
        else if (user.isTeacher()) {
            var students = access.teacherStudents();
            return visibleRows(call, row -> students.contains(row.get("hocsinhId")));
        }
        return call.proceed(args);
    }

    @Around("execution(* com.catalog.CatalogService.getAssignments(..))")
    public Object visibleAssignments(ProceedingJoinPoint call) throws Throwable {
        var user = access.user();
        if (!user.isTeacher()) return call.proceed();
        return visibleRows(call, row -> user.linkedId().equals(row.get("giaovienId")));
    }

    @Around("execution(* com.grade.GradeService.getGrades(..))")
    public Object visibleGrades(ProceedingJoinPoint call) throws Throwable {
        if (!access.user().isTeacher()) return call.proceed();
        var assignments = access.teacherAssignments();
        return visibleRows(call, row -> assignments.contains(new SchoolAccess.Assignment(
                (Long) row.get("lopId"), (Long) row.get("monhocId"), (Integer) row.get("hocky"))));
    }

    @SuppressWarnings("unchecked")
    private List<?> visibleRows(ProceedingJoinPoint call, Predicate<Map<String, Object>> allowed) throws Throwable {
        var rows = (List<Map<String, Object>>) call.proceed();
        return rows.stream().filter(allowed).toList();
    }
}
