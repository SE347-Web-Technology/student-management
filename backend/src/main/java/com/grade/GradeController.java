package com.grade;

import com.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class GradeController {

    private final GradeService service;

    @GetMapping("/grades")
    public ApiResponse<?> getGrades(
            @RequestParam(required = false) Long lopId,
            @RequestParam(required = false) Long monhocId,
            @RequestParam(required = false) Integer hocky) {
        return ApiResponse.ok(service.getGrades(lopId, monhocId, hocky));
    }

    @PutMapping("/grades/batch")
    public ApiResponse<?> saveBatch(@RequestBody List<Map<String, Object>> rows) {
        return ApiResponse.ok(service.saveBatch(rows));
    }

    @GetMapping("/grades/student/{hocsinhId}")
    public ApiResponse<?> getByStudent(
            @PathVariable Long hocsinhId,
            @RequestParam(required = false) Integer hocky) {
        return ApiResponse.ok(service.getByStudent(hocsinhId, hocky));
    }

    @GetMapping("/reports/subject")
    public ApiResponse<?> subjectReport(
            @RequestParam(required = false) Long monhocId,
            @RequestParam(required = false) Integer hocky) {
        return ApiResponse.ok(service.getSubjectReport(monhocId, hocky));
    }

    @GetMapping("/reports/semester")
    public ApiResponse<?> semesterReport(
            @RequestParam(required = false) Integer hocky) {
        return ApiResponse.ok(service.getSemesterReport(hocky));
    }
}
