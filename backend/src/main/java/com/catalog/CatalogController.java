package com.catalog;

import com.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CatalogController {

    private final CatalogService service;

    // ===================== NĂM HỌC =====================

    @GetMapping("/academic-years")
    public ApiResponse<?> getYears() {
        return ApiResponse.ok(service.getYears());
    }

    @PostMapping("/academic-years")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> createYear(@RequestBody NamHoc body) {
        return ApiResponse.ok(service.createYear(body));
    }

    // ===================== LỚP HỌC =====================

    @GetMapping("/classes")
    public ApiResponse<?> getClasses(
            @RequestParam(required = false) Long namhocId,
            @RequestParam(required = false) Integer khoi) {
        return ApiResponse.ok(service.getClasses(namhocId, khoi));
    }

    @PostMapping("/classes")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> createClass(@RequestBody Lop body) {
        return ApiResponse.ok(service.createClass(body));
    }

    @PutMapping("/classes/{id}")
    public ApiResponse<?> updateClass(@PathVariable Long id, @RequestBody Lop body) {
        return ApiResponse.ok(service.updateClass(id, body));
    }

    @PostMapping("/classes/{id}/assign-students")
    public ApiResponse<?> assignStudents(@PathVariable Long id,
                                         @RequestBody Map<String, List<Long>> body) {
        service.assignStudents(id, body.get("studentIds"));
        return ApiResponse.ok("Xếp học sinh vào lớp thành công");
    }

    // ===================== MÔN HỌC =====================

    @GetMapping("/subjects")
    public ApiResponse<?> getSubjects(@RequestParam(required = false) Integer khoi) {
        return ApiResponse.ok(service.getSubjects(khoi));
    }

    @PostMapping("/subjects")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> createSubject(@RequestBody MonHoc body) {
        return ApiResponse.ok(service.createSubject(body));
    }

    // ===================== PHÂN CÔNG =====================

    @GetMapping("/assignments")
    public ApiResponse<?> getAssignments(
            @RequestParam(required = false) Long lopId,
            @RequestParam(required = false) Integer hocky,
            @RequestParam(required = false) Long giaovienId) {
        return ApiResponse.ok(service.getAssignments(lopId, hocky, giaovienId));
    }

    @PostMapping("/assignments")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> createAssignment(@RequestBody PhanCong body) {
        return ApiResponse.ok(service.createAssignment(body));
    }

    // ===================== QUY ĐỊNH =====================

    @GetMapping("/rules")
    public ApiResponse<?> getRules() {
        return ApiResponse.ok(service.getRules());
    }

    @PutMapping("/rules")
    public ApiResponse<?> updateRules(@RequestBody Map<String, Object> body) {
        return ApiResponse.ok(service.updateRules(body));
    }
}
