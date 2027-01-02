import { useSyncExternalStore } from "react";
import { Badge, GRADE_TONE } from "../../components/index.js";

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
  return (
    <Badge tone={GRADE_TONE[row.xepLoai] ?? "red"}>
      {row.xepLoai}{row.dat === false ? " · Chưa đạt" : ""}
    </Badge>
  );
}
