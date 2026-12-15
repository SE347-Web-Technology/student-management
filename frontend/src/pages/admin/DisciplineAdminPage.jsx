import { useEffect, useMemo, useState } from "react";
import { Badge, Button, DataTable, SearchInput, SelectField, StatCard } from "../../components/index.js";
import { disciplineService } from "../../services/disciplineService.js";
import { exportCsv, formatDate } from "../../utils/exportCsv.js";

const TYPES = {
  KHEN_THUONG: { label: "Khen thưởng", tone: "green" },
  KY_LUAT: { label: "Kỷ luật", tone: "amber" },
};

export default function DisciplineAdminPage() {
  const [items, setItems] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [loai, setLoai] = useState("");
  const [lop, setLop] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    disciplineService
      .getAll({})
      .then((list) => setItems([...list].sort((a, b) => String(b.ngayGhinhan).localeCompare(String(a.ngayGhinhan)))))
      .finally(() => setLoading(false));
  }, []);

  const classList = useMemo(
    () => [...new Set(items.map((i) => i.tenLop).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi", { numeric: true })),
    [items]
  );

  const rows = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    return items.filter(
      (i) => (!k || i.hoTen?.toLowerCase().includes(k)) && (!loai || i.loai === loai) && (!lop || i.tenLop === lop)
    );
  }, [items, keyword, loai, lop]);

  const stats = useMemo(() => {
    const rewards = items.filter((i) => i.loai === "KHEN_THUONG");
    const perClass = {};
    rewards.forEach((i) => (perClass[i.tenLop] = (perClass[i.tenLop] || 0) + 1));
    const top = Object.entries(perClass).sort((a, b) => b[1] - a[1])[0];
    return {
      rewards: rewards.length,
      penalties: items.length - rewards.length,
      students: new Set(items.map((i) => i.hocsinhId)).size,
      topClass: top ? top[0] : "—",
      topCount: top ? top[1] : 0,
    };
  }, [items]);

  const columns = [
    { key: "ngayGhinhan", title: "Ngày", width: 110, render: (r) => <span className="text-muted">{formatDate(r.ngayGhinhan)}</span> },
    { key: "hoTen", title: "Học sinh", render: (r) => <span className="text-strong">{r.hoTen}</span> },
    { key: "tenLop", title: "Lớp", render: (r) => <Badge tone="gray">{r.tenLop || "—"}</Badge> },
    { key: "loai", title: "Loại", render: (r) => <Badge tone={TYPES[r.loai]?.tone || "gray"}>{TYPES[r.loai]?.label || r.loai}</Badge> },
    { key: "noiDung", title: "Nội dung", render: (r) => <span style={{ display: "block", minWidth: 220 }}>{r.noiDung}</span> },
    { key: "hinhThuc", title: "Hình thức" },
  ];

  const handleExport = () =>
    exportCsv("ky-luat-khen-thuong", [
      { title: "Ngày ghi nhận", value: (r) => formatDate(r.ngayGhinhan) },
      { title: "Học sinh", value: (r) => r.hoTen },
      { title: "Lớp", value: (r) => r.tenLop },
      { title: "Loại", value: (r) => TYPES[r.loai]?.label || r.loai },
      { title: "Nội dung", value: (r) => r.noiDung },
      { title: "Hình thức", value: (r) => r.hinhThuc },
    ], rows);

  return (
    <div className="ui-stack">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Kỷ luật – Khen thưởng toàn trường (A16)</h1>
          <p className="page-subtitle">
            Tra cứu các bản ghi thành tích và vi phạm của học sinh do giáo viên ghi nhận (T05)
          </p>
        </div>
        <Button variant="outline" icon="download" onClick={handleExport} disabled={rows.length === 0}>
          Xuất danh sách
        </Button>
      </div>

      <div className="grid-stats">
        <StatCard icon="star" tone="green" value={stats.rewards} title="Lượt khen thưởng" subtitle="Năm học 2026–2027" />
        <StatCard icon="alert" tone="amber" value={stats.penalties} title="Lượt kỷ luật" subtitle="Nhắc nhở, khiển trách..." />
        <StatCard icon="users" tone="blue" value={stats.students} title="Học sinh được ghi nhận" subtitle="Có ít nhất 1 bản ghi" />
        <StatCard
          icon="layers"
          tone="purple"
          badge={stats.topCount ? "Dẫn đầu" : undefined}
          value={stats.topClass}
          title="Lớp nhiều khen thưởng nhất"
          subtitle={stats.topCount ? `${stats.topCount} lượt khen thưởng` : "Chưa có khen thưởng"}
        />
      </div>

      <div className="card">
        <div className="toolbar">
          <SearchInput value={keyword} onChange={setKeyword} placeholder="Tìm theo tên học sinh..." width={260} />
          <SelectField
            compact
            aria-label="Lọc theo loại ghi nhận"
            value={loai}
            onChange={(e) => setLoai(e.target.value)}
            options={[
              { value: "", label: "Tất cả loại ghi nhận" },
              { value: "KHEN_THUONG", label: "Khen thưởng" },
              { value: "KY_LUAT", label: "Kỷ luật" },
            ]}
          />
          <SelectField
            compact
            aria-label="Lọc theo lớp"
            value={lop}
            onChange={(e) => setLop(e.target.value)}
            options={[{ value: "", label: "Tất cả lớp" }, ...classList.map((c) => ({ value: c, label: `Lớp ${c}` }))]}
          />
          <span className="ui-toolbar-meta">{loading ? "Đang tải..." : `${rows.length} / ${items.length} bản ghi`}</span>
        </div>
        <DataTable
          data={rows}
          columns={columns}
          pageSize={8}
          unit="bản ghi"
          emptyText={loading ? "Đang tải dữ liệu..." : "Không có bản ghi phù hợp."}
        />
      </div>
    </div>
  );
}
