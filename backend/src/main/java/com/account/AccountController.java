package com.account;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/accounts")
@RequiredArgsConstructor
public class AccountController {
    private final AccountStore accounts;
    private final AccountService service;

    @GetMapping
    public List<AccountView> list() {
        return accounts.all();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AccountView create(@Valid @RequestBody AccountService.NewAccount request) {
        return service.create(request);
    }

    public record Status(@NotNull Boolean isActive) {}

    @PatchMapping("/{id}/status")
    public AccountView status(@PathVariable long id, @Valid @RequestBody Status request) {
        return service.setActive(id, request.isActive());
    }
}
