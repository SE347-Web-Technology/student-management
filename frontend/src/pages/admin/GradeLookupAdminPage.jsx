import { useEffect, useMemo, useState } from "react";
import { Badge, Button, DataTable, GRADE_TONE, SearchInput, SelectField, StatCard } from "../../components/index.js";
import { gradeService } from "../../services/gradeService.js";
import { catalogService } from "../../services/catalogService.js";
import { exportCsv } from "../../utils/exportCsv.js";

const studentCode = (id) => `HS${String(id).padStart(3, "0")}`;
const fmt = (n) => (n === null || n === undefined || n === "" ? "—" : Number(n).toFixed(1));

export default function GradeLookupAdminPage() {
  const [grades, setGrades] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [passMark, setPassMark] = useState(5);
  const [filters, setFilters] = useState({ lopId: "", monhocId: "", hocky: 1 });
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([catalogService.getClasses(), catalogService.getSubjects(), catalogService.getRules()]).then(
      ([clss, subjs, rules]) => {
        setClasses(clss);
        setSubjects(subjs);
        if (rules?.diemDatMon !== undefined) setPassMark(Number(rules.diemDatMon));
      }
    );
  }, []);

  useEffect(() => {
    setLoading(true);
    gradeService
      .getGrades(filters)
      .then(setGrades)
      .finally(() => setLoading(false));
  }, [filters]);

  const rows = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    if (!k) return grades;
    return grades.filter(
      (g) => g.hoTen?.toLowerCase().includes(k) || studentCode(g.hocsinhId).toLowerCase().includes(k)
    );
  }, [grades, keyword]);

  const stats = useMemo(() => {
    const scored = rows.filter((g) => g.diemTrungBinh !== null && g.diemTrungBinh !== undefined);
    const avg = scored.length ? scored.reduce((s, g) => s + Number(g.diemTrungBinh), 0) / scored.length : null;
    const passed = scored.filter((g) => Number(g.diemTrungBinh) >= passMark).length;
    return {
      avg,
      passRate: scored.length ? (passed / scored.length) * 100 : null,
      passed,
      scored: scored.length,
      good: scored.filter((g) => g.xepLoai === "Giỏi").length,
      failed: scored.length - passed,
    };
  }, [rows, passMark]);

  const className = classes.find((c) => String(c.id) === String(filters.lopId))?.tenLop;
  const subject = subjects.find((m) => String(m.id) === String(filters.monhocId));
  const scope = `${className ? `Lớp ${className}` : "Tất cả lớp"} • Học kỳ ${filters.hocky}`;

  const columns = [
    { key: "ma", title: "Mã HS", width: 80, render: (r) => <span className="text-muted text-strong">{studentCode(r.hocsinhId)}</span> },
    { key: "hoTen", title: "Học sinh", render: (r) => <span className="text-strong">{r.hoTen}</span> },
    { key: "tenLop", title: "Lớp", render: (r) => <Badge tone="gray">{r.tenLop}</Badge> },
    { key: "tenMon", title: "Môn học" },
    { key: "thuongXuyen", title: "Thường xuyên", render: (r) => (r.thuongXuyen || []).map(fmt).join(", ") || "—" },
    { key: "giuaKy", title: "Giữa kỳ", render: (r) => fmt(r.giuaKy) },
    { key: "cuoiKy", title: "Cuối kỳ", render: (r) => fmt(r.cuoiKy) },
    {
      key: "diemTrungBinh",
      title: "ĐTB môn",
      render: (r) => (
        <strong className={r.diemTrungBinh !== null && r.diemTrungBinh < passMark ? "text-danger" : ""}>
          {fmt(r.diemTrungBinh)}
        </strong>
      ),
    },
    { key: "xepLoai", title: "Xếp loại", render: (r) => <Badge tone={GRADE_TONE[r.xepLoai] || "gray"}>{r.xepLoai}</Badge> },
  ];

  const handleExport = () =>
    exportCsv(`tra-cuu-diem-HK${filters.hocky}`, [
      { title: "Mã HS", value: (r) => studentCode(r.hocsinhId) },
      { title: "Học sinh", value: (r) => r.hoTen },
      { title: "Lớp", value: (r) => r.tenLop },
      { title: "Môn học", value: (r) => r.tenMon },
      { title: "Thường xuyên", value: (r) => (r.thuongXuyen || []).join(" | ") },
      { title: "Giữa kỳ", value: (r) => r.giuaKy },
      { title: "Cuối kỳ", value: (r) => r.cuoiKy },
      { title: "ĐTB môn", value: (r) => r.diemTrungBinh },
      { title: "Xếp loại", value: (r) => r.xepLoai },
    ], rows);

  return (
    <div className="ui-stack">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Tra cứu điểm toàn trường (A10)</h1>
          <p className="page-subtitle">
            Lọc bảng điểm thành phần, điểm trung bình và xếp loại học lực theo lớp, môn học, học kỳ
          </p>
        </div>
        <Button variant="outline" icon="download" onClick={handleExport} disabled={rows.length === 0}>
          Xuất Excel
        </Button>
      </div>

      <div className="grid-stats">
        <StatCard
          icon="award"
          tone="blue"
          badge={`HK${filters.hocky}`}
          value={stats.avg === null ? "—" : stats.avg.toFixed(2)}
          title={subject ? `Điểm TB môn ${subject.tenMon}` : "Điểm trung bình môn"}
          subtitle={scope}
        />
        <StatCard
          icon="chart"
          tone="green"
          value={stats.passRate === null ? "—" : `${stats.passRate.toFixed(1)}%`}
          title="Tỷ lệ đạt môn"
          subtitle={`${stats.passed} / ${stats.scored} lượt ĐTB ≥ ${passMark.toFixed(1)}`}
        />
        <StatCard icon="star" tone="purple" badge="Giỏi" value={stats.good} title="Lượt xếp loại Giỏi" subtitle="ĐTB môn ≥ 8.0" />
        <StatCard
          icon="users"
          tone="pink"
          badge={stats.failed > 0 ? "Cảnh báo" : undefined}
          value={stats.failed}
          title="Lượt chưa đạt"
          subtitle="Cần phụ đạo bổ sung"
        />
      </div>

      <div className="card">
        <div className="toolbar">
          <SearchInput value={keyword} onChange={setKeyword} placeholder="Tìm theo tên hoặc mã học sinh..." />
          <SelectField
            compact
            aria-label="Lọc theo lớp"
            value={filters.lopId}
            onChange={(e) => setFilters({ ...filters, lopId: e.target.value })}
            options={[{ value: "", label: "Tất cả lớp" }, ...classes.map((c) => ({ value: c.id, label: `Lớp ${c.tenLop}` }))]}
          />
          <SelectField
            compact
            aria-label="Lọc theo môn học"
            value={filters.monhocId}
            onChange={(e) => setFilters({ ...filters, monhocId: e.target.value })}
            options={[
              { value: "", label: "Tất cả môn học" },
              ...subjects.map((m) => ({ value: m.id, label: `${m.tenMon} (Khối ${m.khoiApDung})` })),
            ]}
          />
          <SelectField
            compact
            aria-label="Lọc theo học kỳ"
            value={filters.hocky}
            onChange={(e) => setFilters({ ...filters, hocky: Number(e.target.value) })}
            options={[
              { value: 1, label: "Học kỳ 1" },
              { value: 2, label: "Học kỳ 2" },
            ]}
          />
          <span className="ui-toolbar-meta">{loading ? "Đang tải..." : `${rows.length} kết quả`}</span>
        </div>

        <DataTable
          data={rows}
          columns={columns}
          pageSize={8}
          unit="kết quả"
          rowKey={(r) => `${r.hocsinhId}-${r.monhocId}-${r.hocky}`}
          emptyText={loading ? "Đang tải bảng điểm..." : "Không có điểm phù hợp với bộ lọc."}
        />
      </div>
    </div>
  );
}
