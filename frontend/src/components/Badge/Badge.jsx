export default function Badge({ tone = "blue", children, className = "" }) {
  return <span className={`badge badge-${tone} ${className}`.trim()}>{children}</span>;
}

export const GRADE_TONE = {
  Giỏi: "green",
  Khá: "blue",
  "Trung bình": "amber",
  Yếu: "red",
  Kém: "red",
  "Chưa đạt": "red",
  "Chưa đủ điểm": "gray",
};
