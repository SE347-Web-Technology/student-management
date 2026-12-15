import { useEffect, useState } from "react";
import Pagination from "./Pagination.jsx";
import "../ui.css";

export default function DataTable({
  columns = [],
  data = [],
  emptyText = "Chưa có dữ liệu.",
  pageSize,
  unit = "bản ghi",
  rowKey,
  footerRow,
}) {
  const [page, setPage] = useState(1);
  const paged = Boolean(pageSize);
  const totalPages = paged ? Math.max(1, Math.ceil(data.length / pageSize)) : 1;

  useEffect(() => {
    if (page > totalPages) setPage(1);
  }, [page, totalPages]);

  const start = paged ? (Math.min(page, totalPages) - 1) * pageSize : 0;
  const rows = paged ? data.slice(start, start + pageSize) : data;

  return (
    <div>
      <div className="ui-table-wrap">
        <table className="ui-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} style={{ width: col.width, textAlign: col.align }}>
                  {col.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length || 1} className="ui-table-empty">
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map((row, i) => {
                const idx = start + i;
                const key = rowKey ? rowKey(row, idx) : row.id ?? `${idx}`;
                return (
                  <tr key={key}>
                    {columns.map((col) => (
                      <td key={col.key} style={{ textAlign: col.align }}>
                        {col.render ? col.render(row, idx) : row[col.key]}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
            {footerRow && rows.length > 0 && (
              <tr className="is-total">
                {columns.map((col, i) => (
                  <td key={col.key} style={{ textAlign: col.align }}>
                    {footerRow[i]}
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {paged && (
        <Pagination
          page={Math.min(page, totalPages)}
          pageSize={pageSize}
          total={data.length}
          onChange={setPage}
          unit={unit}
        />
      )}
    </div>
  );
}

export function ProgressCell({ percent, color = "var(--color-primary)", label }) {
  const p = Math.max(0, Math.min(100, Number(percent) || 0));
  return (
    <span className="ui-progress">
      <span className="ui-progress-track">
        <span className="ui-progress-fill" style={{ width: `${p}%`, background: color, display: "block" }} />
      </span>
      {label ?? `${p.toFixed(1)}%`}
    </span>
  );
}
