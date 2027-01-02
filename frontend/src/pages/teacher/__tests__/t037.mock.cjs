// Chạy với Playwright Core và Vite mock trên localhost, không cần thay đổi dữ liệu gốc.
// VITE_PORT=5173 node src/pages/teacher/__tests__/t037.mock.cjs
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

async function check(page) {
  await page.goto(`http://127.0.0.1:${Number(process.env.VITE_PORT || 5173)}/login`);
  await page.locator("form").waitFor();
  await page.evaluate(async () => {
    const { USE_MOCK } = await import("/src/services/apiClient.js");
    if (!USE_MOCK) throw new Error("T037 chỉ chạy với VITE_USE_MOCK=true.");
    const { mockStore } = await import("/src/mocks/mockDb.js");
    const { gradeService } = await import("/src/services/gradeService.js");
    window.fixture = { mockStore, writes: 0, failRead: false };
    const { saveBatch, getGrades } = gradeService;
    gradeService.saveBatch = async (rows) => {
      fixture.writes++;
      const result = await saveBatch(rows);
      fixture.failRead = true;
      return result;
    };
    gradeService.getGrades = async (query) => {
      if (fixture.failRead) {
        fixture.failRead = false;
        throw new Error("Mô phỏng lỗi đọc sau ghi");
      }
      return getGrades(query);
    };
  });
  await page.locator("form input").first().fill("gv01");
  await page.locator('input[type="password"]').fill("123");
  await page.locator('form button[type="submit"]').click();

  const button = (name) => page.getByRole("button", { name, exact: true });
  const navigate = async (path) => {
    const menu = button("Mở menu điều hướng");
    if (await menu.isVisible()) await menu.click();
    await page.locator(`aside a[href="/teacher/${path}"]`).click();
    assert.equal(await page.getByLabel("Lớp", { exact: true }).inputValue(), "1");
  };
  const assertBlocked = async (message) => {
    await page.locator('main [role="alert"]').filter({ hasText: message }).waitFor();
    assert.equal(await page.locator("main form, main td select, main button").count(), 0);
  };

  await page.getByRole("link", { name: "Nhập điểm môn học", exact: true }).click();
  const firstScore = page.locator("main form input").first();
  await firstScore.waitFor();
  for (const name of ["Năm học", "Học kỳ", "Lớp", "Môn học"]) {
    const select = page.getByRole("combobox", { name, exact: true });
    assert.notEqual(await select.evaluate((el) => getComputedStyle(el).backgroundImage), "none");
  }
  if (page.viewportSize().width > 600) {
    const classCell = page.locator("main tbody tr").first().locator("td").nth(1);
    assert.equal(await classCell.evaluate((cell) => {
      const range = document.createRange();
      range.selectNodeContents(cell);
      return range.getClientRects().length;
    }), 1, "Mã lớp phải nằm trên một dòng");
  }

  await firstScore.fill("11");
  await button("Lưu bảng điểm").click();
  await page.getByText("Điểm không hợp lệ", { exact: true }).first().waitFor();
  assert.equal(await firstScore.getAttribute("aria-invalid"), "true");
  assert.equal(await page.evaluate(() => fixture.writes), 0);
  await firstScore.fill("7");
  await button("Lưu bảng điểm").click();
  await button("Kiểm tra lại bảng điểm").click();
  await page.getByText("Đã lưu bảng điểm.", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => fixture.writes), 1);
  assert.equal(await firstScore.inputValue(), "7");

  // Sửa bản nháp sau lỗi đọc phải cho phép lưu giá trị mới.
  await firstScore.fill("6");
  await button("Lưu bảng điểm").click();
  await button("Kiểm tra lại bảng điểm").waitFor();
  await firstScore.fill("8");
  await button("Lưu bảng điểm").click();
  await button("Kiểm tra lại bảng điểm").click();
  await page.getByText("Đã lưu bảng điểm.", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => fixture.writes), 3);
  assert.equal(await firstScore.inputValue(), "8");

  await navigate("attendance");
  const date = page.locator('main input[type="date"]');
  await date.fill("");
  await page.evaluate(() => {
    const rows = fixture.mockStore.attendance;
    fixture.original = structuredClone(rows);
    rows[1].id = rows[0].id;
  });
  await date.fill("2026-11-24");
  await assertBlocked("mã bản ghi không hợp lệ hoặc bị trùng");
  await date.fill("");
  await page.evaluate(() => {
    fixture.mockStore.attendance = fixture.original;
    fixture.mockStore.attendance[1].trangThai = "INVALID";
  });
  await date.fill("2026-11-24");
  await assertBlocked("Trạng thái điểm danh không hợp lệ");
  await page.evaluate(() => { fixture.mockStore.grades[0].phancongId = 99; });
  await navigate("grades");
  await assertBlocked("Bảng điểm không khớp với phân công");
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    for (const [width, height] of [[1440, 960], [390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      page.setDefaultTimeout(5000);
      await check(page);
      await page.close();
      console.log(`T037 OK · ${width} × ${height}`);
    }
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
