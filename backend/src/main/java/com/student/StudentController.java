package com.student;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/students")
@RequiredArgsConstructor
public class StudentController {
    private final StudentService service;

    @GetMapping
    public List<StudentService.Profile> list(@RequestParam(defaultValue = "") String keyword,
                                             @RequestParam(required = false) Long lopId) {
        return service.list(keyword, lopId);
    }

    @GetMapping("/{id}")
    public StudentService.Profile get(@PathVariable long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public StudentService.Profile create(@Valid @RequestBody StudentService.Input input) {
        return service.save(null, input);
    }

    @PutMapping("/{id}")
    public StudentService.Profile update(@PathVariable long id, @Valid @RequestBody StudentService.Input input) {
        return service.save(id, input);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        service.delete(id);
    }
}
