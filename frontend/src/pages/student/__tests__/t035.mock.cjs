// Chạy với Playwright Core và Vite mock. Dữ liệu thử chỉ tồn tại trong trang hiện tại.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

async function check(page) {
  await page.goto(`http://127.0.0.1:${Number(process.env.VITE_PORT || 5173)}/login`);
  await page.evaluate(async () => {
    const { USE_MOCK } = await import("/src/services/apiClient.js");
    if (!USE_MOCK) throw new Error("T035 chỉ chạy với VITE_USE_MOCK=true.");
    const { mockStore } = await import("/src/mocks/mockDb.js");
    const original = mockStore.attendance.find((row) => row.hocsinhId === 1);
    const statuses = ["CO_MAT", "CO_MAT", "CO_MAT", "VANG_CO_PHEP", "VANG_KHONG_PHEP"];
    mockStore.attendance = [
      ...mockStore.attendance.filter((row) => row.hocsinhId !== 1),
      ...statuses.map((trangThai, i) => ({
        ...original, id: 100 + i, ngay: `2026-11-${10 + i}`, hocky: 1, trangThai,
      })),
    ];
  });

  const main = page.locator("main");
  const semester = main.getByRole("combobox", { name: "Học kỳ", exact: true });
  const stats = main.locator(".ui-stat-value");
  const button = (name) => page.getByRole("button", { name, exact: true });
  async function login(username) {
    await page.locator("form input").first().fill(username);
    await page.locator('input[type="password"]').fill("123");
    await page.locator('form button[type="submit"]').click();
    await main.locator(".ui-stat .badge").waitFor();
  }
  async function navigate(path) {
    const menu = button("Mở menu điều hướng");
    if (await menu.isVisible()) await menu.click();
    await page.locator(`aside a[href="/student/${path}"]`).click();
  }
  async function checkReadOnly(hasSemester = true, calendar = false) {
    assert.equal(await main.locator("input, textarea, button:not(.sv3-day button), [contenteditable=true]").count(), 0);
    assert.equal(await main.locator("select").count(), calendar ? 3 : Number(hasSemester));
    if (hasSemester) assert.equal(await semester.count(), 1);
    assert.ok(await main.locator(".ui-table-wrap").evaluateAll((tables) =>
      tables.every((table) => table.scrollWidth <= table.clientWidth)
    ));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }

  await login("hs01");
  await main.getByText("Xin chào Trần Minh Anh").waitFor();
  await checkReadOnly();
  const average = await stats.nth(1).innerText();
  assert.equal(await stats.nth(2).innerText(), "2");
  await navigate("grades");
  await main.locator(".badge-blue").first().waitFor();
  assert.equal(await stats.first().innerText(), average);
  assert.equal(await main.locator("article").count(), page.viewportSize().width <= 600 ? 3 : 0);
  await checkReadOnly();
  await semester.selectOption("2");
  await main.getByText("Học kỳ này chưa có bảng điểm.").waitFor();
  assert.equal(await main.locator("table, article").count(), 0);

  // Dữ liệu sai kiểu không được ép thành 0 hoặc giữ lại kết quả của kỳ trước.
  await page.evaluate(async () => {
    const { mockStore } = await import("/src/mocks/mockDb.js");
    const subject = mockStore.grades.find((row) => row.hocsinhId === 1);
    subject.thuongXuyen = [0, false, 10];
    mockStore.grades.push({ ...subject, hocky: 2, thuongXuyen: [8], giuaKy: "   " });
  });
  for (const term of ["1", "2"]) {
    await semester.selectOption(term);
    await main.getByRole("alert").filter({ hasText: "Điểm thành phần không hợp lệ." }).waitFor();
    assert.equal(await main.locator("table, article, .ui-stat").count(), 0);
  }
  await page.evaluate(async () => {
    const { mockStore } = await import("/src/mocks/mockDb.js");
    const subjects = mockStore.grades.filter((row) => row.hocsinhId === 1 && row.hocky === 1);
    for (const row of subjects) row.cuoiKy = null;
    Object.assign(subjects[0], { thuongXuyen: [0, "0.0", 0], giuaKy: 0, cuoiKy: 0 });
  });
  await semester.selectOption("1");
  await main.getByText("Yếu · Chưa đạt", { exact: true }).waitFor();
  assert.equal(await stats.first().innerText(), "0,0");
  assert.equal(await main.getByText("Chưa đủ điểm", { exact: true }).count(), 2);
  await checkReadOnly();
  await navigate("dashboard");
  await main.locator(".ui-stat .badge-red").waitFor();
  assert.equal(await stats.nth(1).innerText(), "0,0");
  await semester.selectOption("2");
  await main.getByRole("alert").filter({ hasText: "Điểm thành phần không hợp lệ." }).waitFor();
  assert.equal(await stats.nth(1).innerText(), "—");
  assert.equal(await main.locator(".ui-stat .badge").count(), 0);

  await navigate("attendance");
  await main.locator(".badge-red").waitFor();
  assert.deepEqual(await stats.allTextContents(), ["3", "2"]);
  assert.equal(await main.locator(".badge-green").count(), 3);
  assert.equal(await main.locator(".badge-amber").innerText(), "Vắng có phép");
  assert.equal(await main.locator(".badge-red").innerText(), "Vắng không phép");
  await checkReadOnly(true, true);
  const calendar = main.locator(".sv3-calendar");
  const details = calendar.locator(".sv3-day-details");
  assert.equal(await calendar.getByRole("button").count(), 5);
  assert.ok(await calendar.evaluate((el) => {
    const box = el.querySelector(".sv3-weeks").getBoundingClientRect();
    const day = el.querySelector("[aria-pressed=true]").getBoundingClientRect();
    return day.left >= box.left && day.right <= box.right &&
      [...el.querySelectorAll(".sv3-weekdays span")].every((label) => label.scrollHeight <= label.clientHeight);
  }));
  assert.match(await calendar.innerText(), /60%/);
  await calendar.getByRole("button", { name: /13\/11\/2026/ }).click();
  assert.match(await details.innerText(), /Sáng · Toán học · Vắng có phép/);
  await calendar.getByRole("button", { name: /10\/11\/2026/ }).focus();
  assert.match(await details.innerText(), /10\/11\/2026/);
  await semester.selectOption("2");
  await main.getByText("Chưa có lịch sử điểm danh").waitFor();
  assert.deepEqual(await stats.allTextContents(), ["0", "0"]);

  assert.equal(await calendar.count(), 0);
  await page.evaluate(async () => {
    const { mockStore } = await import("/src/mocks/mockDb.js");
    const record = mockStore.attendance.find((row) => row.hocsinhId === 1);
    mockStore.years.push({ id: 22, tenNamhoc: "2025-2026", ngayBatdau: "2025-09-01", ngayKetthuc: "2026-06-01" });
    mockStore.attendance.push(
      { ...record, id: 200, phancongId: 22, ngay: "2025-12-28", trangThai: "VANG_CO_PHEP" },
      { ...record, id: 201, phancongId: 2, tenMon: "Ngữ văn" },
      { ...record, id: 202, phancongId: 2, tenMon: "Ngữ văn", buoiHoc: "CHIEU", trangThai: "VANG_KHONG_PHEP" },
    );
  });
  await navigate("grades");
  await navigate("attendance");
  const subject = main.getByLabel("Môn học", { exact: true });
  await subject.selectOption("Ngữ văn");
  assert.deepEqual(await stats.allTextContents(), ["1", "1"]);
  assert.equal(await main.locator("tbody tr").count(), 2);
  assert.equal(await calendar.getByRole("button").count(), 1);
  assert.equal(await calendar.locator("button [data-status]").count(), 2);
  assert.match(await details.innerText(), /Sáng · Ngữ văn · Có mặt/);
  assert.match(await details.innerText(), /Chiều · Ngữ văn · Vắng không phép/);
  await main.getByLabel("Năm học", { exact: true }).selectOption("22");
  assert.equal(await subject.inputValue(), "");
  assert.deepEqual(await stats.allTextContents(), ["0", "1"]);
  assert.match(await details.innerText(), /28\/12\/2025/);

  await navigate("dashboard");
  await main.locator(".ui-stat .badge-red").waitFor();
  assert.equal(await stats.nth(2).innerText(), "3"); // Không cộng buổi vắng của năm 2025-2026.

  await navigate("discipline");
  await main.getByText("Khen thưởng", { exact: true }).waitFor();
  await checkReadOnly(false);
  await button("Đăng xuất").click();
  await login("hs02");
  await main.getByText("Xin chào Nguyễn Hoàng Nam").waitFor();
  await main.getByText("Chưa xác định được học kỳ điểm danh").waitFor();
  await page.evaluate(async () => {
    const { catalogService } = await import("/src/services/catalogService.js");
    catalogService.getYears = async () => { throw new Error("Không tải được danh mục"); };
  });
  await navigate("attendance");
  await main.getByText(/Chưa xác định được năm học/).waitFor();
  assert.equal(await semester.isDisabled(), true);
  assert.equal(await semester.inputValue(), "all");
  assert.deepEqual(await stats.allTextContents(), ["0", "1"]);
  assert.equal(await calendar.getByRole("button").count(), 1);
  await navigate("discipline");
  await main.getByText("Kỷ luật", { exact: true }).waitFor();
  assert.equal(await main.locator(".badge-green").count(), 0);
  await checkReadOnly(false);

  await page.evaluate(() => {
    const user = JSON.parse(localStorage.getItem("currentUser"));
    localStorage.setItem("currentUser", JSON.stringify({ ...user, linkedId: null }));
    window.dispatchEvent(new Event("storage"));
  });
  await main.getByText("Tài khoản chưa được liên kết với hồ sơ.").waitFor();
  assert.equal(await main.locator("table, article, .ui-stat").count(), 0);
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    for (const [width, height] of [[1440, 960], [390, 844], [600, 844], [601, 844], [900, 960], [901, 960]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      page.setDefaultTimeout(5000);
      await check(page);
      await page.close();
      console.log(`T035 OK · ${width} × ${height}`);
    }
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
