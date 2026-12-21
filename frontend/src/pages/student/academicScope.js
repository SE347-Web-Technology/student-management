// Dùng chung cho hai cổng SV3. Không truy vấn dữ liệu nghiệp vụ của vai trò khác.
import { authService } from "../../services/authService.js";

export function positiveId(value) {
  if (typeof value === "string" && /^[1-9]\d*$/.test(value)) value = Number(value);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function isSchoolDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function readSession(role) {
  const user = authService.getCurrentUser();
  const id = positiveId(user?.id);
  if (!id) return { status: "unauthenticated" };
  if (user.role !== role) return { status: "forbidden" };
  const linkedId = positiveId(user.linkedId);
  if (!linkedId) return { status: "unlinked" };
  return { status: "ready", user: { ...user, id, linkedId } };
}

export function isCurrentSession(user) {
  if (!user) return false;
  const current = readSession(user.role).user;
  return !!current && current.id === user.id && current.linkedId === user.linkedId;
}

// Bỏ cả lỗi lẫn dữ liệu trả về muộn sau khi đổi tài khoản.
export async function loadForSession(session, load) {
  if (session.status !== "ready") return session;
  const { user } = session;
  if (!isCurrentSession(user)) return { status: "stale" };
  try {
    const result = await load(user.linkedId);
    if (!isCurrentSession(user)) return { status: "stale" };
    return { status: "ready", user, data: result };
  } catch (error) {
    if (!isCurrentSession(user)) return { status: "stale" };
    throw error;
  }
}

export function schoolYearForClass(lopId, classes, years) {
  const id = positiveId(lopId);
  if (!id) return null;
  const group = classes.find((row) => positiveId(row.id) === id);
  const yearId = positiveId(group?.namhocId);
  if (!yearId) return null;
  return years.find((row) => positiveId(row.id) === yearId) ?? null;
}

export function semesterNumber(value) {
  const number = positiveId(value);
  return number === 1 || number === 2 ? number : null;
}

// Chỉ dùng trên dữ liệu đã giới hạn theo phiên. Kỳ do người dùng chọn hoặc
// nguồn học vụ xác nhận. Năm học và kỳ duy nhất có dữ liệu không xác định kỳ hiện tại.
export function selectSemester(rows, semester) {
  const hocky = semesterNumber(semester);
  if (!hocky || rows.some((row) => !semesterNumber(row.hocky))) {
    return { status: "unknown-semester", hocky: null, rows: null };
  }
  const matches = rows.filter((row) => semesterNumber(row.hocky) === hocky);
  return { status: matches.length ? "ready" : "empty", hocky, rows: matches };
}
