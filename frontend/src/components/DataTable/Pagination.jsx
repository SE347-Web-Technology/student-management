import Icon from "../Icon/Icon.jsx";
import "../ui.css";

function pageList(page, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (page >= total - 2) [total - 1, total - 2, total - 3].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
}

export default function Pagination({ page, pageSize, total, onChange, unit = "bản ghi" }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <div className="ui-pagination">
      <span className="ui-pagination-summary">
        Hiển thị {from}–{to} trên {total} {unit}
      </span>
      {totalPages > 1 && (
        <div className="ui-pagination-pages">
          <button
            type="button"
            className="ui-page-btn"
            disabled={page <= 1}
            onClick={() => onChange(page - 1)}
            aria-label="Trang trước"
          >
            <Icon name="chevronLeft" size={14} />
          </button>
          {pageList(page, totalPages).map((p, i) =>
            p === "…" ? (
              <span key={`e${i}`} className="ui-page-ellipsis">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                className={`ui-page-btn ${p === page ? "active" : ""}`}
                onClick={() => onChange(p)}
                aria-current={p === page ? "page" : undefined}
              >
                {p}
              </button>
            )
          )}
          <button
            type="button"
            className="ui-page-btn"
            disabled={page >= totalPages}
            onClick={() => onChange(page + 1)}
            aria-label="Trang sau"
          >
            <Icon name="chevronRight" size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
