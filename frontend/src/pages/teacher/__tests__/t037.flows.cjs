// Vite mock + Playwright Core. Giữ cùng tab để học sinh đọc chính dữ liệu giáo viên đã lưu.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

async function installMocks() {
  const { USE_MOCK } = await import("/src/services/apiClient.js");
  if (!USE_MOCK) throw new Error("Chỉ chạy T037 với VITE_USE_MOCK=true.");
  const { mockStore } = await import("/src/mocks/mockDb.js");
  const { gradeService } = await import("/src/services/gradeService.js");
  const { attendanceService } = await import("/src/services/attendanceService.js");
  const { disciplineService } = await import("/src/services/disciplineService.js");
  const { studentService } = await import("/src/services/studentService.js");
  window.db = mockStore;
  window.probe = { reads: 0 };
  for (const [service, method] of [[studentService, "getById"], [gradeService, "getByStudent"],
    [attendanceService, "getByStudent"], [disciplineService, "getAll"]]) {
    const read = service[method];
    service[method] = (...args) => {
      probe.reads++;
      return read(...args);
    };
  }
  for (const [key, service, read, write] of [
    ["grades", gradeService, "getGrades", "saveBatch"],
    ["attendance", attendanceService, "getSession", "saveBatch"],
    ["discipline", disciplineService, "getAll", "create"],
  ]) {
    const state = probe[key] = { writes: 0 };
    const load = service[read], save = service[write];
    service[read] = async (...args) => {
      if (state.failRead) {
        state.failRead = false;
        throw new Error("T037 lỗi đọc");
      }
      const result = await load(...args);
      if (state.delay) {
        state.delay = false;
        await new Promise((resolve) => { state.release = resolve; });
      }
      return result;
    };
    service[write] = async (...args) => {
      state.writes++;
      if (state.reject) return { success: false, message: "T037 lỗi ghi" };
      if (state.dropWrite) return { success: true };
      if (state.holdWrite) {
        state.holdWrite = false;
        await new Promise((resolve) => { state.resumeWrite = resolve; });
      }
      const result = await save(...args);
      if (state.failAfterWrite) {
        state.failRead = true;
        state.failAfterWrite = false;
      }
      return result;
    };
  }
}

async function check(page, width, height) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${Number(process.env.VITE_PORT || 5173)}/login`);
  await page.evaluate(installMocks);
  const main = page.locator("main");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const field = (name) => main.getByLabel(name, { exact: true });
  const text = (value) => main.getByText(value, { exact: true }).first().waitFor();
  async function checkReadOnly() {
    assert.equal(await main.locator("form, input, textarea, button, [contenteditable=true]").count(), 0);
    assert.equal(await main.locator("select").count(), await field("Học kỳ").count());
  }
  const stats = main.locator(".ui-stat-value");
  const term = field("Học kỳ");
  const select = (name, value) => field(name).selectOption(value);
  const assignment = (value) => select("Phân công", value);
  const date = (day) => field("Ngày học").fill(`2026-11-${day}`);
  const status = main.locator("td select");
  const states = () => status.evaluateAll((list) => list.map((el) => el.value));
  const roster = ["Trần Minh Anh", "Nguyễn Hoàng Nam", "Phạm Gia Bảo"];
  const score = (label) => field(`${label} · ${roster[0]}`);
  const writes = (key) => page.evaluate((k) => probe[k].writes, key);
  const configure = (key, options) => page.evaluate(([k, opts]) => { Object.assign(probe[k], opts); }, [key, options]);
  const success = () => main.locator(".ui-toast.success").waitFor();

  async function login(user) {
    if (!page.url().endsWith("/login")) await button("Đăng xuất").click();
    await page.locator("form input").first().fill(user);
    await page.locator('input[type="password"]').fill("123");
    await page.locator('form button[type="submit"]').click();
    await stats.first().waitFor();
  }
  async function open(path) {
    const menu = button("Mở menu điều hướng");
    if (await menu.isVisible()) await menu.click();
    await page.locator(`aside a[href$="/${path}"]`).click();
    await page.waitForURL(`**/*/${path}`);
  }
  async function layout() {
    // Một lượt thay đổi kích thước, lượt desktop còn lại giữ nguyên viewport.
    if (width !== 390) return;
    for (const w of [600, 601, 900, 901, 1440, 390]) {
      await page.setViewportSize({ width: w, height: w === 1440 ? 960 : height });
      await page.waitForFunction((target) => innerWidth === target, w);
      if (page.url().includes("/grades")) {
        await main.locator(w <= 600 ? "article" : "table").first().waitFor();
        assert.equal(await main.locator(w <= 600 ? "table" : "article").count(), 0);
        if (page.url().includes("/teacher/")) {
          assert.equal(await score("TX 1").inputValue(), "7");
          assert.equal(await button("Lưu bảng điểm").count(), 1);
        }
      }
      assert.equal(await button("Mở menu điều hướng").isVisible(), w <= 900);
      assert.equal(await page.locator("aside nav a").count(), 4);
      assert.equal(await page.locator('aside a[aria-current="page"]').count(), 1);
      assert.ok(await page.evaluate(() => {
        const content = document.querySelector("main");
        const css = getComputedStyle(content);
        return document.documentElement.scrollWidth <= innerWidth &&
          (innerWidth > 600 || (css.paddingLeft === "16px" && css.paddingRight === "16px")) &&
          document.querySelector("footer").getBoundingClientRect().top >= content.getBoundingClientRect().bottom - 1;
      }), `${page.url()} · ${w}px`);
    }
  }
  async function recover(key, save, retry, checkDraft) {
    const before = await writes(key);
    await configure(key, { reject: true });
    await button(save).click();
    await text("T037 lỗi ghi");
    await checkDraft();
    assert.equal(await writes(key), before + 1, key);
    await configure(key, { reject: false, holdWrite: true, failAfterWrite: true });
    await button(save).evaluate((el) => { el.click(); el.click(); });
    await page.waitForFunction((k) => !!probe[k].resumeWrite, key);
    assert.equal(await writes(key), before + 2, key);
    assert.equal(await main.locator("button.btn-primary").isDisabled(), true);
    await page.evaluate((k) => probe[k].resumeWrite(), key);
    await button(retry).waitFor();
    await main.getByRole("alert").filter({ hasText: "Chưa xác minh" }).waitFor();
    assert.equal(await writes(key), before + 2, key);
    await checkDraft();
    await button(retry).click();
    await success();
    assert.equal(await writes(key), before + 2, key);
  }
  async function late(key, start, change, ready) {
    await configure(key, { delay: true });
    await start();
    await page.waitForFunction((k) => !!probe[k].release, key);
    await change();
    await ready();
    await page.evaluate(async (k) => {
      probe[k].release();
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, key);
    await ready();
  }

  await login("gv02");
  assert.equal(await stats.first().innerText(), "1");
  assert.equal(await main.locator("tbody tr").count(), 2);
  await login("gv01");
  assert.equal(await stats.first().innerText(), "2");
  await layout();
  await main.getByRole("link", { name: "Nhập điểm môn học" }).click();
  await score("TX 1").waitFor();
  assert.equal(await field("Phân công").inputValue(), "1");
  assert.deepEqual(await main.locator('input[aria-label^="TX 1 ·"]').evaluateAll((list) =>
    list.map((el) => el.getAttribute("aria-label").split(" · ")[1])), roster);
  await configure("grades", { failRead: true });
  await assignment("4");
  await text("T037 lỗi đọc");
  await late("grades", () => assignment("1"), () => assignment("4"),
    () => field("TX 1 · Lê Ngọc Hân").waitFor());
  await assignment("1");
  await score("TX 1").fill("7");
  await layout();
  assert.equal(await score("TX 1").inputValue(), "7");
  assert.equal(await button("Lưu bảng điểm").count(), 1);
  if (width === 390) {
    await page.evaluate(() => {
      Object.defineProperty(visualViewport, "height", { configurable: true, value: innerHeight - 300 });
      visualViewport.dispatchEvent(new Event("resize"));
    });
    await page.waitForFunction(() => document.querySelector("main form").style.getPropertyValue("--sv3-keyboard-inset") === "300px");
    await button("Lưu bảng điểm").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    for (const item of [field("Cuối kỳ · Phạm Gia Bảo"), button("Lưu bảng điểm")]) {
      const box = await item.boundingBox();
      assert.ok(box.y >= 64 && box.y + box.height <= height - 300, JSON.stringify(box));
    }
    await page.evaluate(() => { delete visualViewport.height; visualViewport.dispatchEvent(new Event("resize")); });
  }
  for (const invalid of ["11", "-1"]) {
    await score("TX 1").fill(invalid);
    await button("Lưu bảng điểm").click();
    await text("Nhập điểm từ 0 đến 10.");
    assert.equal(await score("TX 2").inputValue(), "9");
    assert.equal(await writes("grades"), 0);
  }
  await button("Thêm cột TX").click();
  for (const [key, value] of [["TX 1", "0"], ["TX 2", "10"], ["TX 3", "7,5"], ["Giữa kỳ", "8"], ["Cuối kỳ", ""]]) {
    await score(key).fill(value);
  }
  await recover("grades", "Lưu bảng điểm", "Kiểm tra lại bảng điểm", async () => {
    assert.equal(await score("TX 3").inputValue(), "7,5");
  });
  await assignment("4");
  await assignment("1");
  await text("Chưa đủ điểm");
  assert.deepEqual(await Promise.all(["TX 1", "TX 2", "TX 3", "Giữa kỳ", "Cuối kỳ"].map(
    (label) => score(label).inputValue()
  )), ["0", "10", "7.5", "8", ""]);
  await text("Yếu · Chưa đạt");
  for (const [key, value] of [["TX 1", "8"], ["TX 2", "9"], ["TX 3", ""], ["Cuối kỳ", "9"]]) {
    await score(key).fill(value);
  }
  await button("Lưu bảng điểm").click();
  await success();
  await assignment("4");
  await assignment("1");
  await main.getByText(/8,6/).first().waitFor();
  await text("Giỏi");
  assert.equal(await score("TX 1").inputValue(), "8");
  assert.equal(await score("TX 2").inputValue(), "9");
  console.log(width, "Q2 teacher OK");

  await open("dashboard");
  await main.getByRole("link", { name: "Điểm danh buổi học" }).click();
  assert.equal(await field("Phân công").inputValue(), "1");
  await configure("attendance", { failRead: true });
  await date(23);
  await text("T037 lỗi đọc");
  await late("attendance", () => date(25), () => date(24), () => text("Buổi đã lưu"));
  assert.deepEqual(await states(), ["CO_MAT", "VANG_CO_PHEP", "CO_MAT"]);
  assert.deepEqual(await main.locator("tbody td:first-child").allTextContents(), roster);
  await date(25);
  await text("Buổi chưa lưu");
  await layout();
  await button("Lưu điểm danh").click();
  await text("Chọn trạng thái cho tất cả học sinh trước khi lưu.");
  assert.equal(await writes("attendance"), 0);
  const expected = ["VANG_KHONG_PHEP", "CO_MAT", "VANG_CO_PHEP"];
  for (const [i, value] of expected.entries()) await status.nth(i).selectOption(value);
  await recover("attendance", "Lưu điểm danh", "Tải lại buổi điểm danh",
    async () => assert.deepEqual(await states(), expected));
  await date(24);
  await text("Buổi đã lưu");
  await date(25);
  await text("Buổi đã lưu");
  assert.deepEqual(await states(), expected);
  await page.evaluate(() => {
    const first = db.attendance[0];
    for (const [i, trangThai] of ["CO_MAT", "VANG_CO_PHEP", "CO_MAT", "VANG_CO_PHEP"].entries()) {
      db.attendance.push({ ...first, id: i + 100, ngay: "2026-11-" + (26 + i),
        phancongId: i === 3 ? 90 : 1, hocky: i === 3 ? 2 : 1, trangThai });
    }
  });
  console.log(width, "Q1 roster + Q3 teacher OK");

  await open("discipline");
  const student = (id) => select("Học sinh", id);
  await configure("discipline", { failRead: true });
  await student("1");
  await text("T037 lỗi đọc");
  await student("2");
  await text("Đi học trễ 2 buổi liên tiếp");
  await late("discipline", () => student("1"), () => student("2"), () => text("Đi học trễ 2 buổi liên tiếp"));
  await student("1");
  await text("Đạt giải Nhì Olympic Toán cấp trường");
  await field("Ngày ghi nhận").fill("2026-11-26");
  await field("Nội dung").fill("   ");
  await button("Lưu ghi nhận").click();
  await text("Nhập nội dung ghi nhận.");
  assert.equal(await writes("discipline"), 0);
  const reward = "T037 " + "Hoàn thành tốt dự án học tập. ".repeat(6).trim();
  const penalty = "T037 Đi học muộn";
  const record = async (content, tone, label, method) => {
    const row = main.locator("tbody tr").filter({ hasText: content });
    await row.waitFor();
    assert.equal(await row.count(), 1);
    assert.equal(await row.locator(".badge-" + tone).innerText(), label);
    assert.deepEqual(await row.locator("td").allTextContents(), [label, content, method, "26/11/2026"]);
  };
  const checkHistory = async () => {
    await record(reward, "green", "Khen thưởng", "Giấy khen");
    await record(penalty, "amber", "Kỷ luật", "Nhắc nhở");
  };
  await field("Nội dung").fill(reward);
  await field("Hình thức").fill("Giấy khen");
  await recover("discipline", "Lưu ghi nhận", "Tải lại lịch sử",
    async () => assert.equal(await field("Nội dung").inputValue(), reward));
  await select("Loại ghi nhận", "KY_LUAT");
  await field("Nội dung").fill(penalty);
  await field("Hình thức").fill("Nhắc nhở");
  await button("Lưu ghi nhận").click();
  await checkHistory();
  await layout();
  console.log(width, "Q4 teacher OK");

  await login("hs01");
  await text("Xin chào Trần Minh Anh");
  assert.equal(await main.locator(".dashboard-hero-sub").innerText(), "2026-2027");
  await text("Giỏi");
  assert.deepEqual(await stats.allTextContents(), ["10A1", "8,5", "2"]);
  await layout();
  await open("grades");
  await text("8,6");
  await text("7,9");
  await text("8,9");
  assert.equal(await stats.first().innerText(), "8,5");
  await layout();
  await term.selectOption("2");
  await text("Học kỳ này chưa có bảng điểm.");
  await page.evaluate(() => {
    db.grades.find((r) => r.hocsinhId === 1 && r.monhocId === 2).giuaKy = 7.3;
  });
  await term.selectOption("1");
  await text("8,4");
  await term.selectOption("2");
  await text("Học kỳ này chưa có bảng điểm.");
  const longName = "Tiếng Anh chuyên đề giao tiếp và kỹ năng thuyết trình nâng cao";
  await page.evaluate((name) => {
    for (const r of db.grades.filter((r) => r.hocsinhId === 1 && r.monhocId !== 1)) {
      r.cuoiKy = null;
      if (r.monhocId === 3) Object.assign(r, { tenMon: name, thuongXuyen: [0, 10, 7.5] });
    }
  }, longName);
  await term.selectOption("1");
  await text(longName);
  await text("0, 10, 7.5");
  assert.equal(await stats.first().innerText(), "8,6");
  if (width === 390) {
    assert.ok(await main.getByText(longName).evaluate((el) => el.scrollWidth <= el.clientWidth && el.offsetHeight > 30));
  }
  await open("attendance");
  await main.locator(".badge-red").waitFor();
  assert.deepEqual(await stats.allTextContents(), ["3", "2"]);
  assert.equal(await main.locator("tbody tr").count(), 5);
  await layout();
  await term.selectOption("2");
  await main.locator("tbody tr").filter({ hasText: "29/11/2026" }).waitFor();
  assert.deepEqual(await stats.allTextContents(), ["0", "1"]);
  await open("discipline");
  await checkHistory();
  await layout();
  console.log(width, "Q2–Q4 student OK");

  // Giữ phản hồi điểm của hs01 tới sau khi hs02 đã đăng nhập.
  await page.evaluate(async () => {
    const { gradeService } = await import("/src/services/gradeService.js");
    const read = gradeService.getByStudent;
    gradeService.getByStudent = async (...args) => {
      gradeService.getByStudent = read;
      const result = await read(...args);
      await new Promise((resolve) => { probe.releaseStudent = resolve; });
      return result;
    };
  });
  await open("grades");
  await page.waitForFunction(() => !!probe.releaseStudent);
  // Năm học phải theo lớp của hồ sơ, không lấy nhãn mặc định trên header.
  await page.evaluate(() => {
    db.years.push({ id: 99, tenNamhoc: "2027-2028" });
    db.classes.find((row) => row.id === 1).namhocId = 99;
  });
  await login("hs02");
  assert.equal(await main.locator(".dashboard-hero-sub").innerText(), "2027-2028");
  await text("Xin chào Nguyễn Hoàng Nam");
  await text("6,7");
  await checkReadOnly();
  await open("grades");
  await text("6,9");
  await page.evaluate(async () => {
    probe.releaseStudent();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await text("6,9");
  assert.equal(await stats.first().innerText(), "6,7");
  assert.equal(await main.locator(".badge").count(), 2);
  await checkReadOnly();
  assert.ok(!(await main.innerText()).includes(longName));
  await open("attendance");
  await text("Có mặt");
  assert.deepEqual(await stats.allTextContents(), ["1", "1"]);
  await checkReadOnly();
  assert.equal(await main.locator("tbody tr").count(), 2);
  await open("discipline");
  await text("Đi học trễ 2 buổi liên tiếp");
  assert.equal(await main.locator("tbody tr").count(), 1);
  await checkReadOnly();
  await page.evaluate(() => { db.attendance = []; db.disciplines = []; });
  await open("attendance");
  await text("Chưa có lịch sử điểm danh");
  await open("discipline");
  await text("Chưa có ghi nhận");
  const reads = await page.evaluate(() => {
    const user = JSON.parse(localStorage.getItem("currentUser"));
    localStorage.setItem("currentUser", JSON.stringify({ ...user, linkedId: null }));
    window.dispatchEvent(new Event("storage"));
    return probe.reads;
  });
  for (const path of ["dashboard", "grades", "attendance", "discipline"]) {
    await open(path);
    await text("Tài khoản chưa được liên kết với hồ sơ.");
    assert.equal(await main.locator("table, article, .ui-stat, button, input, select").count(), 0);
    assert.equal(await page.evaluate(() => probe.reads), reads);
  }

  await login("gv01");
  for (const path of ["grades", "attendance"]) {
    await page.evaluate((route) => {
      history.pushState({}, "", "/teacher/" + route + "?phancongId=2");
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, path);
    await text("Phân công đã chọn không hợp lệ.");
    assert.equal(await main.locator("input, button, td select").count(), 0);
  }
  await assignment("1");
  await date(30);
  await text("Buổi chưa lưu");
  for (const el of await status.all()) await el.selectOption("CO_MAT");
  const count = await writes("attendance");
  await page.evaluate(() => { db.assignments = db.assignments.filter((r) => r.id !== 1); });
  await button("Lưu điểm danh").click();
  await text("Phân công đã thay đổi. Vui lòng tải lại trang.");
  assert.equal(await writes("attendance"), count);
  await open("grades");
  await assignment("4");
  const newScore = field("TX 1 · Lê Ngọc Hân");
  await text("Chưa có dòng điểm");
  await newScore.fill("8");
  await field("Giữa kỳ · Lê Ngọc Hân").fill("8");
  await field("Cuối kỳ · Lê Ngọc Hân").fill("9");
  // Dịch vụ báo thành công nhưng chưa thực sự ghi dữ liệu.
  await configure("grades", { dropWrite: true });
  await button("Lưu bảng điểm").click();
  await main.getByText(/Chưa xác minh được lần lưu bảng điểm/).waitFor();
  assert.equal(await main.locator(".ui-toast.success").count(), 0);
  assert.equal(await newScore.inputValue(), "8");
  await configure("grades", { dropWrite: false });
  await button("Lưu bảng điểm").click();
  await success();
  await assignment("");
  await assignment("4");
  assert.equal(await newScore.inputValue(), "8");
  assert.equal(await main.getByText("Chưa có dòng điểm").count(), 0);
  await newScore.fill("9");
  await button("Lưu bảng điểm").click();
  await success();
  const savedGrades = await page.evaluate(() => db.grades.filter((row) => row.phancongId === 4));
  assert.equal(savedGrades.length, 1);
  const [saved] = savedGrades;
  assert.deepEqual([saved.hoTen, saved.tenLop, saved.tenMon, saved.diemTrungBinh, saved.xepLoai, saved.dat],
    ["Lê Ngọc Hân", "11A1", "Toán học", 8.7, "Giỏi", true]);
  // Một dòng sai lớp phải hủy cả đợt lưu, kể cả dòng hợp lệ đứng trước.
  const batch = await page.evaluate(async () => {
    const { gradeService } = await import("/src/services/gradeService.js");
    const row = db.grades.find((r) => r.phancongId === 4);
    const before = JSON.stringify(db.grades);
    try {
      await gradeService.saveBatch([{ ...row, cuoiKy: 0 }, { ...row, hocsinhId: 1 }]);
      return { rejected: false };
    } catch (error) {
      return { rejected: true, message: error.message, unchanged: JSON.stringify(db.grades) === before };
    }
  });
  assert.equal(batch.rejected, true);
  assert.match(batch.message, /không khớp với bảng điểm/);
  assert.equal(batch.unchanged, true);
  const longStudent = "Lê Ngọc Hân Nguyễn Hoàng Minh Anh Trần Phạm Bảo Châu";
  await page.evaluate((name) => { db.students.find((r) => r.lopId === 2).hoTen = name; }, longStudent);
  await assignment("");
  await assignment("4");
  const nameCell = main.getByText(longStudent, { exact: false }).first();
  await nameCell.waitFor();
  assert.ok(await nameCell.evaluate((el) => el.scrollWidth <= el.clientWidth));
  if (width === 390) assert.ok(await nameCell.evaluate((el) => el.offsetHeight > 30));
  await page.evaluate(() => { db.students = db.students.filter((r) => r.lopId !== 2); });
  await open("attendance");
  await assignment("4");
  await date(26);
  await text("Lớp chưa có học sinh.");
  assert.equal(await button("Lưu điểm danh").isDisabled(), true);
  await open("grades");
  await assignment("4");
  await text("Lớp chưa có học sinh.");
  assert.equal(await main.locator("form").count(), 0);
  await page.evaluate(() => { db.assignments = []; });
  await open("dashboard");
  await text("Bạn chưa được phân công lớp nào.");
  assert.equal(await main.locator("a").count(), 0);

  assert.deepEqual(errors, []);
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    await Promise.all([[1440, 960], [390, 844]].map(async ([width, height]) => {
      const page = await browser.newPage({ viewport: { width, height } });
      page.setDefaultTimeout(5000);
      try {
        await check(page, width, height);
      } catch (error) {
        console.error("T037 failed", width, page.url());
        throw error;
      }
      console.log("T037 flows OK", width, height);
    }));
  } finally {
    await browser.close();
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
