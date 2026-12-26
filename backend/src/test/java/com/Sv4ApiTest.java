package com;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import java.io.IOException;
import java.time.LocalDate;
import java.util.Map;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.jwt.secret=test-only-secret-for-integration-tests-32-bytes",
        "spring.sql.init.schema-locations=file:../database/schema/01_init_10_core_tables.sql,file:../database/seed/02_seed_sample_data.sql,classpath:sv4-schema.sql"
})
@AutoConfigureMockMvc
class Sv4ApiTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcClient db;
    static EmbeddedPostgres postgres;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry properties) throws IOException {
        postgres = EmbeddedPostgres.builder().start();
        properties.add("spring.datasource.url", () -> postgres.getJdbcUrl("postgres", "postgres"));
    }

    @AfterAll
    static void stopDatabase() throws IOException {
        if (postgres != null) postgres.close();
    }

    private JsonNode call(String method, String path, String token, Object body, int expected) throws Exception {
        var req = request(HttpMethod.valueOf(method), "/api" + path);
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (body != null) req.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body));
        var bytes = mvc.perform(req).andExpect(status().is(expected)).andReturn().getResponse().getContentAsByteArray();
        return bytes.length == 0 ? json.nullNode() : json.readTree(bytes);
    }

    private String login(String username) throws Exception {
        return call("POST", "/auth/login", null, Map.of("username", username, "password", "123"), 200).get("token").asText();
    }

    @Test
    void loginAndLogoutRevokeOnlyTheCurrentSession() throws Exception {
        call("GET", "/auth/me", null, null, 401);
        call("POST", "/auth/login", null, Map.of("username", "giaovu", "password", "wrong"), 401);
        String first = login("giaovu");
        String second = login("giaovu");
        var me = call("GET", "/auth/me", first, null, 200);
        assertThat(me.path("role").asText()).isEqualTo("GIAO_VU");
        assertThat(me.path("fullName").asText()).isEqualTo("Nguyễn Thị Minh (Giáo vụ)");
        assertThat(me.has("passwordHash")).isFalse();
        call("POST", "/auth/logout", first, null, 200);
        call("GET", "/auth/me", first, null, 401);
        call("GET", "/auth/me", second, null, 200);
    }

    @Test
    void loginUsesCredentialsEvenWhenAnOldSessionHasEnded() throws Exception {
        String expired = login("giaovu");
        call("POST", "/auth/logout", expired, null, 200);
        call("POST", "/auth/login", expired, Map.of("username", "hs01", "password", "wrong"), 401);
        var login = call("POST", "/auth/login", expired, Map.of("username", "hs01", "password", "123"), 200);
        assertThat(login.path("user").path("role").asText()).isEqualTo("PHU_HUYNH");
        call("GET", "/auth/me", expired, null, 401);
        call("GET", "/accounts", login.get("token").asText(), null, 403);
    }

    @Test
    void cannotDisableTheLastActiveAdmin() throws Exception {
        String token = login("giaovu");
        long id = call("GET", "/auth/me", token, null, 200).get("id").asLong();
        var error = call("PATCH", "/accounts/" + id + "/status", token, Map.of("isActive", false), 409);
        assertThat(error.get("message").asText()).contains("ít nhất một tài khoản Giáo vụ");
        assertThat(call("GET", "/auth/me", token, null, 200).get("isActive").asBoolean()).isTrue();
    }

    @Test
    void concurrentAdminLocksLeaveOneActiveAdmin() throws Exception {
        String firstToken = login("giaovu");
        long firstId = call("GET", "/auth/me", firstToken, null, 200).get("id").asLong();
        var secondAccount = Map.of("username", "giaovu-2", "role", "GIAO_VU", "password", "123");
        long secondId = call("POST", "/accounts", firstToken, secondAccount, 201).get("id").asLong();
        try (var workers = Executors.newFixedThreadPool(2)) {
            String secondToken = login("giaovu-2");
            var start = new CyclicBarrier(2);
            var first = workers.submit(() -> lockAdminAtBarrier(firstId, firstToken, start));
            var second = workers.submit(() -> lockAdminAtBarrier(secondId, secondToken, start));
            int firstStatus = first.get(15, TimeUnit.SECONDS);
            int secondStatus = second.get(15, TimeUnit.SECONDS);
            assertThat(new int[]{firstStatus, secondStatus}).containsExactlyInAnyOrder(200, 409);
            call("GET", "/auth/me", firstToken, null, firstStatus == 409 ? 200 : 401);
            call("GET", "/auth/me", secondToken, null, secondStatus == 409 ? 200 : 401);
        } finally {
            db.sql("UPDATE taikhoan SET is_active = true WHERE id = ?").param(firstId).update();
            db.sql("DELETE FROM taikhoan WHERE id = ?").param(secondId).update();
        }
    }

    private int lockAdminAtBarrier(long id, String token, CyclicBarrier start) throws Exception {
        var req = patch("/api/accounts/{id}/status", id).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(Map.of("isActive", false)));
        start.await(10, TimeUnit.SECONDS);
        return mvc.perform(req).andReturn().getResponse().getStatus();
    }

    @Test
    void parentsCanOnlyReadTheirLinkedChild() throws Exception {
        String parent = login("hs01");
        assertThat(call("GET", "/auth/me", parent, null, 200).get("linkedId").asLong()).isEqualTo(1);
        assertThat(call("GET", "/students/1", parent, null, 200).get("tenLop").asText()).isEqualTo("10A1");
        for (String path : new String[]{"/students", "/students/2", "/accounts", "/teachers", "/disciplines?hocsinhId=2",
                "/grades/student/2", "/attendance/student/2", "/reports/semester"})
            call("GET", path, parent, null, 403);
        var records = call("GET", "/disciplines", parent, null, 200).get("data");
        assertThat(records.size()).isPositive();
        records.forEach(record -> assertThat(record.get("hocsinhId").asLong()).isEqualTo(1));
    }

    @Test
    void teacherSeesAssignedClassesAndCannotWriteForAnotherAssignment() throws Exception {
        String teacher = login("gv02");
        var students = call("GET", "/students", teacher, null, 200);
        assertThat(students.size()).isPositive();
        students.forEach(student -> assertThat(student.get("lopId").asLong()).isIn(1L, 2L));
        call("GET", "/students/5", teacher, null, 403);
        call("GET", "/disciplines", teacher, null, 200);
        call("GET", "/attendance?phancongId=1&ngay=2026-11-24&buoiHoc=SANG", teacher, null, 403);
        call("PUT", "/grades/batch", teacher, new Object[]{Map.of("phancongId", 1, "hocsinhId", 1)}, 403);
        call("PUT", "/attendance/batch", teacher, new Object[]{Map.of("phancongId", 1, "hocsinhId", 1)}, 403);
        call("POST", "/teachers", teacher, Map.of("hoTen", "Giáo viên"), 403);
    }

    @Test
    void teacherOnlyReceivesDataFromTheirAssignments() throws Exception {
        String teacher = login("gv02");
        var visible = call("GET", "/grades", teacher, null, 200).get("data");
        assertThat(visible.size()).isPositive();
        visible.forEach(row -> {
            assertThat(row.get("lopId").asLong()).isEqualTo(1);
            assertThat(row.get("monhocId").asLong()).isIn(2L, 3L);
        });
        assertThat(call("GET", "/assignments?giaovienId=1", teacher, null, 200).get("data").size()).isZero();
        call("GET", "/disciplines?hocsinhId=5", teacher, null, 403);
    }

    private void assertCannotReopenWithoutProfile(long accountId, String admin) throws Exception {
        String path = "/accounts/" + accountId + "/status";
        var error = call("PATCH", path, admin, Map.of("isActive", true), 409);
        assertThat(error.get("message").asText()).contains("hồ sơ liên kết");
        assertThat(db.sql("SELECT is_active FROM taikhoan WHERE id = ?")
                .param(accountId).query(Boolean.class).single()).isFalse();
    }

    @Test
    void teacherCrudAndAccountLockAreConsistent() throws Exception {
        String admin = login("giaovu");
        var teacher = call("POST", "/teachers", admin, Map.of("hoTen", "Giáo viên mới"), 201);
        long teacherId = teacher.get("id").asLong();
        String path = "/teachers/" + teacherId;
        call("PUT", path, admin, Map.of("hoTen", "Giáo viên đã sửa"), 200);
        assertThat(call("GET", path, admin, null, 200).get("hoTen").asText()).endsWith("đã sửa");
        var account = Map.of("username", "gv-test", "password", "123", "role", "GIAO_VIEN", "linkedId", teacherId);
        long accountId = call("POST", "/accounts", admin, account, 201).get("id").asLong();
        call("POST", "/accounts", admin, Map.of("username", "gv-conflict", "password", "123",
                "role", "GIAO_VIEN", "linkedId", teacherId), 409);
        var accounts = call("GET", "/accounts", admin, null, 200);
        accounts.forEach(a -> assertThat(a.get("username").asText()).isNotEqualTo("gv-conflict"));
        var found = call("GET", "/teachers?keyword=gv-test", admin, null, 200);
        assertThat(found.get(0).get("taikhoanId").asLong()).isEqualTo(accountId);
        String session = login("gv-test");
        assertThat(call("GET", "/students", session, null, 200).size()).isZero();
        assertThat(call("GET", "/disciplines", session, null, 200).get("data").size()).isZero();
        String statusPath = "/accounts/" + accountId + "/status";
        var locked = call("PATCH", statusPath, admin, Map.of("isActive", false), 200);
        assertThat(locked.get("isActive").asBoolean()).isFalse();
        call("POST", "/auth/login", null, Map.of("username", "gv-test", "password", "123"), 401);
        call("PATCH", statusPath, admin, Map.of("isActive", true), 200);
        call("GET", "/auth/me", session, null, 401);
        String newSession = login("gv-test");
        call("DELETE", path, admin, null, 204);
        call("GET", path, admin, null, 404);
        call("GET", "/auth/me", newSession, null, 401);
        assertCannotReopenWithoutProfile(accountId, admin);
        call("DELETE", "/teachers/1", admin, null, 409);
    }

    @Test
    void studentAdmissionSearchEditAndDelete() throws Exception {
        String admin = login("giaovu");
        String dob = LocalDate.now().minusYears(16).toString();
        call("POST", "/students", admin, Map.of("hoTen", "Quá tuổi", "ngaySinh", LocalDate.now().minusYears(21)), 400);
        call("POST", "/students", admin, Map.of("hoTen", "Sai lớp", "ngaySinh", dob, "lopId", 99999), 404);
        var student = call("POST", "/students", admin, Map.of("hoTen", "Học sinh mới", "ngaySinh", dob, "lopId", 1), 201);
        long id = student.get("id").asLong();
        String path = "/students/" + id;
        assertThat(call("GET", "/students?keyword=" + id + "&lopId=1", admin, null, 200).get(0).get("id").asLong()).isEqualTo(id);
        var saved = call("PUT", path, admin, Map.of("hoTen", "Tên mới", "ngaySinh", dob, "quanHePhuHuynh", "Mẹ"), 200);
        assertThat(saved.get("quanHePhuHuynh").asText()).isEqualTo("Mẹ");
        assertThat(saved.get("lopId").isNull()).isTrue();
        var parent = call("POST", "/accounts", admin, Map.of("username", "hs-test", "password", "123",
                "role", "PHU_HUYNH", "linkedId", id), 201);
        assertThat(parent.get("fullName").asText()).isEqualTo("Tên mới");
        String parentToken = login("hs-test");
        call("GET", path, parentToken, null, 200);
        call("DELETE", path, admin, null, 204);
        call("GET", path, admin, null, 404);
        call("GET", "/auth/me", parentToken, null, 401);
        assertCannotReopenWithoutProfile(parent.get("id").asLong(), admin);
        call("DELETE", "/students/1", admin, null, 409);
    }

    @Test
    void corsAllowsTheFrontendAndTeacherWritesAreAttributedToTheSession() throws Exception {
        mvc.perform(request(HttpMethod.OPTIONS, "/api/accounts/1/status")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "PATCH")
                        .header("Access-Control-Request-Headers", "Authorization,Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
        String teacher = login("gv01");
        var note = Map.of("hocsinhId", 1, "loai", "KHEN_THUONG", "noiDung", "Tiến bộ",
                "ngayGhinhan", "2026-11-25", "nguoiGhinhanId", 1);
        var saved = call("POST", "/disciplines", teacher, note, 201).get("data");
        long author = db.sql("SELECT nguoi_ghinhan_id FROM kyluat WHERE id = ?")
                .param(saved.get("id").asLong()).query(Long.class).single();
        assertThat(author).isEqualTo(2);
        var own = call("GET", "/assignments", teacher, null, 200).get("data");
        assertThat(own.size()).isPositive();
        own.forEach(a -> assertThat(a.get("giaovienId").asLong()).isEqualTo(1));
    }
}
