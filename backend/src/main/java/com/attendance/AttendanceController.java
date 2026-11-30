package com.attendance;

import com.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/attendance")
@RequiredArgsConstructor
public class AttendanceController {

    private final AttendanceService service;

    @GetMapping
    public ApiResponse<?> getAttendance(
            @RequestParam Long phancongId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate ngay,
            @RequestParam String buoiHoc) {
        return ApiResponse.ok(service.getAttendance(phancongId, ngay, buoiHoc));
    }

    @PutMapping("/batch")
    public ApiResponse<?> saveBatch(@RequestBody List<Map<String, Object>> rows) {
        return ApiResponse.ok(service.saveBatch(rows));
    }

    @GetMapping("/student/{hocsinhId}")
    public ApiResponse<?> getByStudent(@PathVariable Long hocsinhId) {
        return ApiResponse.ok(service.getByStudent(hocsinhId));
    }
}
