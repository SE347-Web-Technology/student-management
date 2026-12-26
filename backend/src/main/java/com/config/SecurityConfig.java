package com.config;

import com.account.AccountStore;
import com.security.AuthService;
import com.security.SchoolSession;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import jakarta.servlet.DispatcherType;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.util.matcher.AntPathRequestMatcher;
import org.springframework.web.cors.*;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

@Configuration
public class SecurityConfig {
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    SecretKey jwtKey(@Value("${app.jwt.secret}") String secret) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) throw new IllegalArgumentException("JWT_SECRET cần ít nhất 32 byte");
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    JwtEncoder encoder(SecretKey key) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(key));
    }

    @Bean
    JwtDecoder decoder(SecretKey key) {
        var decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(AuthService.ISSUER));
        return decoder;
    }

    @Bean
    CorsConfigurationSource cors(@Value("${app.cors.origins}") List<String> origins) {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(origins);
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Content-Type", "Authorization"));
        var paths = new UrlBasedCorsConfigurationSource();
        paths.registerCorsConfiguration("/api/**", cors);
        return paths;
    }

    @Bean
    SecurityFilterChain api(HttpSecurity http, CorsConfigurationSource cors, AccountStore accounts) throws Exception {
        var login = new AntPathRequestMatcher("/api/auth/login", "POST");
        var tokens = new DefaultBearerTokenResolver();
        return http.csrf(csrf -> csrf.disable())
                .cors(c -> c.configurationSource(cors))
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a -> a
                    .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                    .requestMatchers(login).permitAll()
                    .requestMatchers("/api/auth/me", "/api/auth/logout").authenticated()
                    .requestMatchers(HttpMethod.GET, "/api/students/*", "/api/grades/student/*",
                            "/api/attendance/student/*", "/api/disciplines").authenticated()
                    .requestMatchers(HttpMethod.GET, "/api/students", "/api/assignments", "/api/subjects",
                            "/api/grades", "/api/attendance").hasAnyRole("GIAO_VU", "GIAO_VIEN")
                    .requestMatchers(HttpMethod.PUT, "/api/grades/batch", "/api/attendance/batch").hasAnyRole("GIAO_VU", "GIAO_VIEN")
                    .requestMatchers(HttpMethod.POST, "/api/disciplines").hasAnyRole("GIAO_VU", "GIAO_VIEN")
                    .requestMatchers("/api/**").hasRole("GIAO_VU")
                    .anyRequest().denyAll())
                .oauth2ResourceServer(o -> o
                    .bearerTokenResolver(request -> login.matches(request) ? null : tokens.resolve(request))
                    .jwt(j -> j.jwtAuthenticationConverter(jwt -> authenticate(jwt, accounts))))
                .build();
    }

    private UsernamePasswordAuthenticationToken authenticate(Jwt jwt, AccountStore accounts) {
        UUID session;
        long id;
        try {
            session = UUID.fromString(jwt.getId());
            id = Long.parseLong(jwt.getSubject());
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new InvalidBearerTokenException("Token không hợp lệ");
        }
        var user = accounts.activeSession(session, id)
                .orElseThrow(() -> new InvalidBearerTokenException("Phiên đăng nhập đã kết thúc"));
        return UsernamePasswordAuthenticationToken.authenticated(new SchoolSession(user, session), null,
                List.of(new SimpleGrantedAuthority("ROLE_" + user.role())));
    }
}
