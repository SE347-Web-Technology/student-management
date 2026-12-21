import { useSyncExternalStore } from "react";

const mobileQuery = "(max-width: 600px)";

function subscribe(onChange) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function isMobile() {
  return window.matchMedia(mobileQuery).matches;
}

export function useGradeCards() {
  return useSyncExternalStore(subscribe, isMobile);
}

export function SubjectClassification({ row }) {
  if (row.dat == null) return <span>{row.xepLoai}</span>;
  return (
    <span className={`badge ${row.dat ? "badge-success" : "badge-danger"}`}>
      {row.xepLoai}{row.dat ? "" : " · Chưa đạt"}
    </span>
  );
}
