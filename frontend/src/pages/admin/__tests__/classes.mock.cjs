// Chạy bằng Playwright Core với Vite mock. Dữ liệu chỉ thay đổi trong tab kiểm thử.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

async function check(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const dialog = page.getByRole("dialog");
  const button = (name, root = dialog) => root.getByRole("button", { name, exact: true });
  const tab = (name) => dialog.getByRole("tab", { name, exact: true }).click();
  const field = (name) => dialog.getByLabel(name, { exact: true });
  const visible = (name) => dialog.getByText(name, { exact: true }).waitFor();
  const rows = dialog.locator("tbody tr");

  await page.goto(`http://127.0.0.1:${Number(process.env.VITE_PORT || 5173)}/login`);
  const rejected = await page.evaluate(async () => {
    const { USE_MOCK } = await import("/src/services/apiClient.js");
    if (!USE_MOCK) throw new Error("Chỉ chạy với VITE_USE_MOCK=true.");
    const { mockStore } = await import("/src/mocks/mockDb.js");
    const { catalogService } = await import("/src/services/catalogService.js");
    const save = catalogService.assignStudentsToClass;
    const before = JSON.stringify(mockStore.students);
    const invalid = await Promise.allSettled([
      save(1, [4, true]), save(1, [4, 99999]), save(1, [1, 4]), save(1, []), save(null, [4]),
    ]);
    if (before !== JSON.stringify(mockStore.students)) throw new Error("Yêu cầu lỗi vẫn thay đổi danh sách lớp.");
    window.enrollmentCalls = [];
    catalogService.assignStudentsToClass = async (id, ids) => {
      enrollmentCalls.push({ id, ids });
      if (enrollmentCalls.length === 1) return { success: false, message: "Lỗi lưu thử" };
      const result = await save(id, ids);
      const getClasses = catalogService.getClasses;
      catalogService.getClasses = async () => {
        catalogService.getClasses = getClasses;
        throw new Error("Lỗi đọc sau xếp lớp");
      };
      return result;
    };
    mockStore.rules.siSoToiDa = 11;
    for (let i = 1; i <= 11; i++) {
      mockStore.students.push({ id: 100 + i, lopId: 3, hoTen: "Học sinh thử " + i });
    }
    return invalid.every((result) => result.status === "rejected");
  });
  assert.ok(rejected);
  await page.locator("form input").first().fill("giaovu");
  await page.locator('input[type="password"]').fill("123");
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL("**/admin/dashboard");
  const menu = button("Mở menu điều hướng", page);
  if (await menu.isVisible()) await menu.click();
  await page.locator('aside a[href="/admin/classes"]').click();
  await page.locator("main tr").filter({ hasText: "10A1" }).getByText("Chi tiết").click();
  await visible("Trần Minh Anh");
  assert.equal(await rows.count(), 3);
  await visible("3/11 học sinh");
  await button("Xếp học sinh").click();
  const pick = (name) => dialog.getByRole("checkbox", { name, exact: true });
  const free = pick("Chọn Võ Khánh Linh #5");
  const transfer = pick("Chọn Lê Ngọc Hân #4");
  const search = field("Tìm học sinh");
  await free.waitFor();
  assert.equal(await pick("Chọn Trần Minh Anh #1").count(), 0);
  await field("Lọc theo lớp").selectOption("free");
  assert.equal(await transfer.count(), 0);
  await free.check();
  await field("Lọc theo lớp").selectOption("all");
  await search.fill("le ngoc han");
  await transfer.check();
  await visible("1 học sinh sẽ chuyển từ lớp hiện tại sang 10A1.");
  await search.fill("");
  await field("Sắp xếp").selectOption("id");
  assert.ok(await free.isChecked());
  assert.ok(await transfer.isChecked());
  assert.equal(await dialog.locator(".enroll-options input").first().getAttribute("aria-label"), "Chọn Lê Ngọc Hân #4");
  await field("Lọc theo lớp").selectOption("3");
  assert.ok(await pick("Chọn tất cả (11)").isDisabled());
  for (const box of (await dialog.locator(".enroll-options input").all()).slice(0, 6)) await box.check();
  assert.ok(await dialog.locator(".enroll-options input").last().isDisabled());
  await button("Hủy").click();
  await visible("3/11 học sinh");
  assert.equal(await page.evaluate(() => enrollmentCalls.length), 0);
  await button("Đóng").click();

  await page.locator("main tr").filter({ hasText: "10A1" }).getByText("+ Xếp học sinh").click();
  await field("Lọc theo lớp").selectOption("free");
  await pick("Chọn tất cả (1)").check();
  await field("Lọc theo lớp").selectOption("2");
  await transfer.check();
  await visible("5/11");
  await field("Lọc theo lớp").selectOption("all");
  if (page.viewportSize().width < 800) {
    const toggle = dialog.locator(".enroll-toggle");
    await toggle.click();
    await dialog.locator(".enroll-roster").waitFor();
    await toggle.click();
  } else {
    const left = await dialog.locator(".enroll-current").boundingBox();
    const right = await dialog.locator(".enroll-picker").boundingBox();
    assert.ok(left.x + left.width <= right.x);
  }
  await button("Lưu (2)").click();
  await visible("Lỗi lưu thử");
  assert.ok(await transfer.isChecked());
  await button("Lưu (2)").evaluate((el) => { el.click(); el.click(); });
  await dialog.getByRole("alert").filter({ hasText: "Lỗi đọc sau xếp lớp" }).waitFor();
  assert.ok(await transfer.isChecked());
  assert.ok(await free.isDisabled());
  await button("Kiểm tra lại").click();
  await rows.getByText("Võ Khánh Linh", { exact: true }).waitFor();
  await visible("5/11 học sinh");
  assert.equal(await rows.count(), 5);
  const calls = await page.evaluate(() => enrollmentCalls);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1], { id: 1, ids: [4, 5] });

  await page.evaluate(async () => {
    const { catalogService } = await import("/src/services/catalogService.js");
    const load = catalogService.getAssignments;
    catalogService.getAssignments = async () => {
      catalogService.getAssignments = load;
      throw new Error("Lỗi tải thử");
    };
  });
  await tab("Phân công");
  await button("Thử lại").click();
  await visible("Ngữ văn");
  assert.equal(await rows.count(), 3);
  await button("Thêm phân công").click();
  assert.deepEqual(await field("Môn học").locator("option").allTextContents(), ["Chọn môn học", "Tin học"]);
  await field("Môn học").selectOption("4");
  await field("Giáo viên").selectOption("3");
  await page.evaluate(async () => {
    const { catalogService } = await import("/src/services/catalogService.js");
    const create = catalogService.createAssignment;
    window.assignmentWrites = 0;
    catalogService.createAssignment = async (payload) => {
      assignmentWrites++;
      const result = await create(payload);
      const read = catalogService.getAssignments;
      catalogService.getAssignments = async () => {
        catalogService.getAssignments = read;
        return { success: true, data: [] };
      };
      catalogService.createAssignment = create;
      return result;
    };
  });
  await button("Lưu phân công").evaluate((el) => { el.click(); el.click(); });
  await dialog.getByRole("alert").filter({ hasText: "Chưa tìm thấy phân công" }).waitFor();
  assert.equal(await dialog.getByText("Đã lưu phân công giảng dạy.").count(), 0);
  await button("Thử lại").click();
  await visible("Đã lưu phân công giảng dạy.");
  assert.equal(await page.evaluate(() => assignmentWrites), 1);
  await visible("Tin học");
  assert.equal(await rows.count(), 4);
  await button("Đóng").click();

  await button("11A1", page).click();
  await visible("Lớp chưa có học sinh.");
  await tab("Phân công");
  await visible("Toán học");
  assert.equal(await rows.count(), 1);
  await button("Thêm phân công").click();
  assert.ok(await field("Môn học").isDisabled());
  await field("Học kỳ").selectOption("2");
  await field("Môn học").selectOption("5");
  await field("Giáo viên").selectOption("2");
  await button("Lưu phân công").click();
  await visible("Học kỳ 2");
  assert.equal(await rows.count(), 2);
  await button("Đóng").click();

  await button("12A1", page).click();
  await visible("11/11 học sinh");
  assert.ok(await button("Đã đủ sĩ số").isDisabled());
  await button("Trang sau").click();
  await visible("Học sinh thử 11");
  await tab("Phân công");
  await visible("Lớp chưa có phân công giảng dạy.");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    for (const [width, height] of [[1440, 960], [390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      page.setDefaultTimeout(5000);
      await check(page);
      await page.close();
      console.log(`Classes OK · ${width} × ${height}`);
    }
  } finally {
    await browser.close();
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
