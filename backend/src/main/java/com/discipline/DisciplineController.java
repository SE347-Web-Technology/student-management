package com.discipline;

import com.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/disciplines")
@RequiredArgsConstructor
public class DisciplineController {

    private final DisciplineService service;

    @GetMapping
    public ApiResponse<?> getDisciplines(
            @RequestParam(required = false) Long hocsinhId,
            @RequestParam(required = false) String loai) {
        return ApiResponse.ok(service.getDisciplines(hocsinhId, loai));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> create(@RequestBody KyLuat body) {
        return ApiResponse.ok(service.create(body));
    }
}
