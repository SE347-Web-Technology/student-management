package com.teacher;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/teachers")
@RequiredArgsConstructor
public class TeacherController {
    private final TeacherService service;
    public record Input(@NotBlank @Size(max = 100) String hoTen) {}

    @GetMapping
    public List<TeacherService.Profile> list(@RequestParam(defaultValue = "") String keyword) {
        return service.list(keyword);
    }

    @GetMapping("/{id}")
    public TeacherService.Profile get(@PathVariable long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TeacherService.Profile create(@Valid @RequestBody Input input) {
        return service.create(input.hoTen());
    }

    @PutMapping("/{id}")
    public TeacherService.Profile update(@PathVariable long id, @Valid @RequestBody Input input) {
        return service.update(id, input.hoTen());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        service.delete(id);
    }
}
