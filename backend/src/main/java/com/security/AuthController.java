package com.security;

import com.account.AccountView;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService service;
    public record Login(@NotBlank @Size(max = 50) String username, @NotBlank @Size(max = 72) String password) {}

    @PostMapping("/login")
    public AuthService.LoginResult login(@Valid @RequestBody Login request) {
        return service.login(request.username(), request.password());
    }

    @GetMapping("/me")
    public AccountView me(@AuthenticationPrincipal SchoolSession session) {
        return session.user();
    }

    @PostMapping("/logout")
    public Map<String, String> logout(@AuthenticationPrincipal SchoolSession session) {
        service.logout(session);
        return Map.of("message", "Đăng xuất thành công");
    }
}
