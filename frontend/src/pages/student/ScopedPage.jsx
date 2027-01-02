import { useEffect, useState } from "react";
import { isCurrentSession, readSession } from "./academicScope.js";

export function ScopedPage({ role, children }) {
  const [, refresh] = useState(0);
  useEffect(() => {
    const onStorage = () => refresh((value) => value + 1);
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const session = readSession(role);
  if (session.status !== "ready") {
    return <div className="sv3-page"><ScopeStatus status={session.status} /></div>;
  }
  const { user } = session;
  return <div className="sv3-page" key={`${user.role}:${user.id}:${user.linkedId}`}>{children(user)}</div>;
}

export function useScopedResource(user, load) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    let active = true;
    async function run() {
      try {
        const value = await load();
        if (active && isCurrentSession(user)) setResult({ load, value });
      } catch (error) {
        if (active && isCurrentSession(user)) {
          setResult({ load, value: { status: "error", message: error.message } });
        }
      }
    }
    queueMicrotask(() => {
      if (active && isCurrentSession(user)) run();
    });
    return () => { active = false; };
  }, [user.role, user.id, user.linkedId, load]);

  return result?.load === load && isCurrentSession(user) ? result.value : { status: "loading" };
}

export function ScopeStatus({ status, message }) {
  const labels = {
    unlinked: "Tài khoản chưa được liên kết với hồ sơ.",
    unauthenticated: "Vui lòng đăng nhập để tiếp tục.",
    forbidden: "Tài khoản không có quyền truy cập trang này.",
    "not-found": "Không tìm thấy hồ sơ được liên kết.",
    loading: "Đang tải dữ liệu…",
    stale: "Phiên đã thay đổi. Vui lòng mở lại trang.",
    error: message || "Không tải được dữ liệu.",
    "unknown-semester": "Chưa xác định được học kỳ.",
  };
  return <p role={status === "error" ? "alert" : "status"}>{labels[status]}</p>;
}
