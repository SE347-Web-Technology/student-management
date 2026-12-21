import { gradeService } from "../../services/gradeService.js";
import { studentService } from "../../services/studentService.js";
import {
  loadForSession,
  positiveId,
  readSession,
  schoolYearForClass,
  selectSemester,
  semesterNumber,
} from "./academicScope.js";

// P02–P04 dùng trực tiếp hàm này, không cần tải lại hồ sơ hoặc nhận ID từ trang.
export function loadStudentData(load) {
  return loadForSession(readSession("PHU_HUYNH"), load);
}

// P01 chỉ ghép danh mục được phép. getClasses hiện không lọc được theo lopId.
export async function loadStudentScope({ classes = [], years = [] } = {}) {
  const result = await loadStudentData((hocsinhId) => studentService.getById(hocsinhId));
  if (result.status !== "ready") return result;
  const { user, data: student } = result;
  if (student === null) return { status: "not-found" };
  if (positiveId(student?.id) !== user.linkedId) {
    throw new Error("Hồ sơ trả về không khớp với học sinh được liên kết.");
  }
  const schoolYear = schoolYearForClass(student.lopId, classes, years);
  return { status: "ready", user, student, schoolYear };
}

// P01/P02 chỉ truy vấn khi biết kỳ, tránh mặc định kỳ 1 của gradeService.
export async function loadStudentGrades(semester) {
  const hocky = semesterNumber(semester);
  const result = await loadStudentData((id) => hocky ? gradeService.getByStudent(id, hocky) : []);
  if (result.status !== "ready") return result;
  const { user, data } = result;
  if (!Array.isArray(data) || data.some((row) => positiveId(row?.hocsinhId) !== user.linkedId)) {
    throw new Error("Bảng điểm không hợp lệ cho học sinh được liên kết.");
  }
  return { user, ...selectSemester(data, hocky) };
}
