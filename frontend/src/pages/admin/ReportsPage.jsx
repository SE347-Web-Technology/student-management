import { useEffect, useMemo, useState } from "react";
import {
  Badge,
  BarChart,
  Button,
  DataTable,
  DonutChart,
  GRADE_TONE,
  Legend,
  ProgressCell,
  SelectField,
  StatCard,
  Tabs,
} from "../../components/index.js";
import { gradeService } from "../../services/gradeService.js";
import { catalogService } from "../../services/catalogService.js";
import { exportCsv } from "../../utils/exportCsv.js";

const TARGET = 90;
const pct = (a, b) => (b ? (a / b) * 100 : 0);
const rateColor = (p) => (p >= TARGET ? "var(--color-primary)" : "var(--color-warning)");
const byClassName = (a, b) => a.tenLop.localeCompare(b.tenLop, "vi", { numeric: true });

const GRADE_COLORS = {
  Giỏi: "var(--color-success)",
  Khá: "var(--color-primary)",
  "Trung bình": "var(--color-warning)",
  "Chưa đạt": "var(--color-danger)",
};

export default function ReportsPage() {
  const [tab, setTab] = useState("subject");
  const [subjects, setSubjects] = useState([]);
  const [years, setYears] = useState([]);
  const [monhocId, setMonhocId] = useState("");
  const [hocky, setHocky] = useState(1);
  const [subjectRows, setSubjectRows] = useState([]);
  const [semesterRows, setSemesterRows] = useState([]);

  useEffect(() => {
    Promise.all([catalogService.getSubjects(), catalogService.getYears()]).then(([subjs, yrs]) => {
      setSubjects(subjs);
      setYears(yrs);
      if (subjs.length) setMonhocId((cur) => cur || String(subjs[0].id));
    });
  }, []);

  useEffect(() => {
    if (!monhocId) return;
    gradeService.getSubjectReport({ monhocId, hocky }).then((rows) => setSubjectRows([...rows].sort(byClassName)));
  }, [monhocId, hocky]);

  useEffect(() => {
    gradeService.getSemesterReport({ hocky }).then(setSemesterRows);
  }, [hocky]);

  const subjectName = subjects.find((m) => String(m.id) === String(monhocId))?.tenMon || "";
  const yearOptions = years.length
    ? years.map((y) => ({ value: y.id, label: `Năm học ${y.tenNamhoc}` }))
    : [{ value: "", label: "Năm học 2026–2027" }];

  return (
    <div className="ui-stack">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">
            {tab === "subject" ? "Báo cáo tổng kết môn học (A11)" : "Báo cáo tổng kết học kỳ (A12)"}
          </h1>
          <p className="page-subtitle">
            {tab === "subject"
              ? "Thống kê sĩ số, số lượng đạt và tỷ lệ đạt theo từng lớp cho một môn học trong học kỳ"
              : "Tổng hợp kết quả học lực cuối học kỳ theo từng lớp và phân bố xếp loại toàn trường"}
          </p>
        </div>
        <div className="toolbar no-print" style={{ marginBottom: 0 }}>
          <Button variant="outline" icon="printer" onClick={() => window.print()}>
            In báo cáo
          </Button>
          <Button
            icon="download"
            onClick={() => (tab === "subject" ? exportSubject(subjectRows, subjectName, hocky) : exportSemester(semesterRows, hocky))}
          >
            Xuất Excel
          </Button>
        </div>
      </div>

      <div className="toolbar no-print" style={{ marginBottom: 0 }}>
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: "subject", label: "Tổng kết môn học (A11)" },
            { value: "semester", label: "Tổng kết học kỳ (A12)" },
          ]}
        />
        <span style={{ flex: 1 }} />
        {tab === "subject" && (
          <SelectField
            compact
            aria-label="Chọn môn học"
            value={monhocId}
            onChange={(e) => setMonhocId(e.target.value)}
            options={subjects.map((m) => ({ value: m.id, label: `Môn: ${m.tenMon} (Khối ${m.khoiApDung})` }))}
          />
        )}
        <SelectField
          compact
          aria-label="Chọn học kỳ"
          value={hocky}
          onChange={(e) => setHocky(Number(e.target.value))}
          options={[
            { value: 1, label: "Học kỳ 1" },
            { value: 2, label: "Học kỳ 2" },
          ]}
        />
        <SelectField compact aria-label="Chọn năm học" options={yearOptions} />
      </div>

      {tab === "subject" ? (
        <SubjectReport rows={subjectRows} subjectName={subjectName} hocky={hocky} />
      ) : (
        <SemesterReport rows={semesterRows} hocky={hocky} />
      )}
    </div>
  );
}

function SubjectReport({ rows, subjectName, hocky }) {
  const total = rows.reduce((a, r) => a + r.siSo, 0);
  const passed = rows.reduce((a, r) => a + r.soDat, 0);
  const rate = pct(passed, total);
  const lowest = rows.length ? rows.reduce((m, r) => (pct(r.soDat, r.siSo) < pct(m.soDat, m.siSo) ? r : m)) : null;
  const lowestRate = lowest ? pct(lowest.soDat, lowest.siSo) : 0;

  const columns = [
    { key: "stt", title: "STT", width: 56, render: (_, i) => i + 1 },
    { key: "tenLop", title: "Lớp", render: (r) => <span className="text-link">{r.tenLop}</span> },
    { key: "siSo", title: "Sĩ số" },
    { key: "soDat", title: "Số lượng đạt" },
    { key: "tyLe", title: "Tỷ lệ đạt", render: (r) => { const p = pct(r.soDat, r.siSo); return <ProgressCell percent={p} color={rateColor(p)} />; } },
  ];

  return (
    <>
      <div className="grid-stats">
        <StatCard icon="chart" tone="blue" badge={`HK${hocky}`} value={total} title="Tổng lượt đánh giá" subtitle={`Môn ${subjectName} • ${rows.length} lớp`} />
        <StatCard icon="award" tone="green" value={passed} title="Số lượng đạt" subtitle="ĐTB môn ≥ điểm đạt (A14)" />
        <StatCard icon="layers" tone="purple" badge={`Mục tiêu ${TARGET}%`} value={total ? `${rate.toFixed(1)}%` : "—"} title="Tỷ lệ đạt toàn trường" subtitle={`${passed} / ${total} lượt đánh giá`} />
        <StatCard
          icon="users"
          tone="pink"
          badge={lowest ? "Thấp nhất" : undefined}
          value={lowest ? lowest.tenLop : "—"}
          title="Lớp cần chú ý"
          subtitle={lowest ? `Tỷ lệ đạt thấp nhất: ${lowestRate.toFixed(1)}%` : "Chưa có dữ liệu"}
        />
      </div>

      <div className="ui-row-split">
        <div className="card">
          <div className="ui-card-head">
            <div className="ui-card-title">
              Bảng tổng kết môn {subjectName} – Học kỳ {hocky}
            </div>
            <div className="ui-card-subtitle">Điểm đạt môn theo quy định học vụ (A14)</div>
          </div>
          <DataTable
            data={rows}
            columns={columns}
            rowKey={(r) => r.tenLop}
            emptyText="Môn học này chưa có điểm trong học kỳ đã chọn."
            footerRow={["", "Tổng cộng", total, passed, <ProgressCell key="t" percent={rate} color="var(--color-success)" />]}
          />
        </div>

        <div className="card">
          <div className="ui-card-head">
            <div className="ui-card-title">Tỷ lệ đạt theo lớp (A13)</div>
            <div className="ui-card-subtitle">Biểu đồ cột • trục tung bắt đầu từ 50%</div>
          </div>
          <BarChart data={rows.map((r) => ({ label: r.tenLop, value: pct(r.soDat, r.siSo) }))} threshold={TARGET} />
          <hr className="ui-divider" />
          <Legend
            items={[
              { label: `Đạt mục tiêu (≥ ${TARGET}%)`, color: "var(--color-primary)" },
              { label: `Dưới mục tiêu (< ${TARGET}%)`, color: "var(--color-warning)" },
            ]}
          />
          {lowest && lowestRate < TARGET && (
            <div className="ui-note" style={{ marginTop: 16 }}>
              Lớp {lowest.tenLop} có tỷ lệ đạt thấp nhất ({lowestRate.toFixed(1)}%). Đề xuất tổ chức phụ đạo môn{" "}
              {subjectName} trước kỳ thi cuối kỳ.
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function SemesterReport({ rows, hocky }) {
  const { classes, totals, byGrade } = useMemo(() => {
    const map = {};
    rows.forEach((r) => {
      const c = (map[r.tenLop] ||= { tenLop: r.tenLop, siSo: 0, gioi: 0, kha: 0, tb: 0, chuaDat: 0, chuaDu: 0, sum: 0, n: 0 });
      c.siSo += 1;
      if (r.xepLoai === "Giỏi") c.gioi += 1;
      else if (r.xepLoai === "Khá") c.kha += 1;
      else if (r.xepLoai === "Trung bình") c.tb += 1;
      else if (r.xepLoai === "Chưa đủ điểm") c.chuaDu += 1;
      else c.chuaDat += 1;
      if (typeof r.diemTbHk === "number") {
        c.sum += r.diemTbHk;
        c.n += 1;
      }
    });
    const list = Object.values(map).sort(byClassName);
    const t = list.reduce(
      (a, c) => ({ siSo: a.siSo + c.siSo, gioi: a.gioi + c.gioi, kha: a.kha + c.kha, tb: a.tb + c.tb, chuaDat: a.chuaDat + c.chuaDat, chuaDu: a.chuaDu + c.chuaDu }),
      { siSo: 0, gioi: 0, kha: 0, tb: 0, chuaDat: 0, chuaDu: 0 }
    );
    const grades = {};
    list.forEach((c) => {
      const khoi = (c.tenLop.match(/^\d+/) || ["?"])[0];
      const g = (grades[khoi] ||= { sum: 0, n: 0 });
      g.sum += c.sum;
      g.n += c.n;
    });
    return { classes: list, totals: t, byGrade: grades };
  }, [rows]);

  const evaluated = (c) => c.siSo - c.chuaDu;
  const passOf = (c) => c.gioi + c.kha + c.tb;
  const totalRate = pct(passOf(totals), evaluated(totals));
  const segments = [
    { label: "Giỏi", value: totals.gioi, color: GRADE_COLORS["Giỏi"] },
    { label: "Khá", value: totals.kha, color: GRADE_COLORS["Khá"] },
    { label: "Trung bình", value: totals.tb, color: GRADE_COLORS["Trung bình"] },
    { label: "Chưa đạt", value: totals.chuaDat, color: GRADE_COLORS["Chưa đạt"] },
  ];
  const ev = evaluated(totals);

  const classColumns = [
    { key: "stt", title: "STT", width: 48, render: (_, i) => i + 1 },
    { key: "tenLop", title: "Lớp", render: (r) => <span className="text-link">{r.tenLop}</span> },
    { key: "siSo", title: "Sĩ số" },
    { key: "gioi", title: "Giỏi", render: (r) => <strong style={{ color: "var(--color-success-text)" }}>{r.gioi}</strong> },
    { key: "kha", title: "Khá", render: (r) => <strong style={{ color: "var(--color-info-text)" }}>{r.kha}</strong> },
    { key: "tb", title: "TB", render: (r) => <strong style={{ color: "var(--color-warning-text)" }}>{r.tb}</strong> },
    { key: "chuaDat", title: "Chưa đạt", render: (r) => <strong className="text-danger">{r.chuaDat}</strong> },
    { key: "tyLe", title: "Tỷ lệ đạt", render: (r) => { const p = pct(passOf(r), evaluated(r)); return <ProgressCell percent={p} color={rateColor(p)} />; } },
  ];

  const studentColumns = [
    { key: "hoTen", title: "Học sinh", render: (r) => <span className="text-strong">{r.hoTen}</span> },
    { key: "tenLop", title: "Lớp", render: (r) => <Badge tone="gray">{r.tenLop}</Badge> },
    { key: "diemTbHk", title: "ĐTB học kỳ", render: (r) => <strong>{typeof r.diemTbHk === "number" ? r.diemTbHk.toFixed(1) : r.diemTbHk}</strong> },
    { key: "xepLoai", title: "Xếp loại", render: (r) => <Badge tone={GRADE_TONE[r.xepLoai] || "gray"}>{r.xepLoai}</Badge> },
  ];

  return (
    <>
      <div className="grid-stats">
        <StatCard icon="users" tone="blue" badge={`HK${hocky}`} value={totals.siSo} title="Tổng số học sinh" subtitle={`Học kỳ ${hocky} • ${classes.length} lớp`} />
        <StatCard icon="award" tone="green" badge={ev ? `${totalRate.toFixed(1)}%` : undefined} value={passOf(totals)} title="Đạt học kỳ" subtitle={`Trên ${ev} học sinh đủ điểm`} />
        <StatCard icon="star" tone="purple" badge={ev ? `${pct(totals.gioi, ev).toFixed(1)}%` : undefined} value={totals.gioi} title="Học sinh Giỏi" subtitle="ĐTB học kỳ ≥ 8.0" />
        <StatCard icon="chart" tone="pink" badge={ev ? `${pct(totals.chuaDat, ev).toFixed(1)}%` : undefined} value={totals.chuaDat} title="Chưa đạt" subtitle="Cần xét thi lại / rèn luyện hè" />
      </div>

      <div className="ui-row-split">
        <div className="card">
          <div className="ui-card-head">
            <div className="ui-card-title">Bảng tổng kết Học kỳ {hocky} theo lớp</div>
            <div className="ui-card-subtitle">Đạt học kỳ = xếp loại từ Trung bình trở lên</div>
          </div>
          <DataTable
            data={classes}
            columns={classColumns}
            rowKey={(r) => r.tenLop}
            emptyText="Chưa có dữ liệu điểm của học kỳ này."
            footerRow={["", "Tổng", totals.siSo, totals.gioi, totals.kha, totals.tb, totals.chuaDat, <ProgressCell key="t" percent={totalRate} color="var(--color-success)" />]}
          />
        </div>

        <div className="card">
          <div className="ui-card-head">
            <div className="ui-card-title">Phân bố xếp loại học lực (A13)</div>
            <div className="ui-card-subtitle">Học kỳ {hocky} • {ev} học sinh đủ điểm</div>
          </div>
          <div className="ui-donut-row">
            <DonutChart segments={segments} centerLabel={ev} centerSub="học sinh" />
            <Legend vertical items={segments.map((s) => ({ ...s, value: `${s.value} • ${pct(s.value, ev).toFixed(1)}%` }))} />
          </div>
          <hr className="ui-divider" />
          <div className="ui-card-title" style={{ fontSize: "0.875rem" }}>ĐTB học kỳ theo khối</div>
          {Object.keys(byGrade).length === 0 && <div className="ui-empty-chart">Chưa có dữ liệu.</div>}
          {Object.entries(byGrade).map(([khoi, g]) => {
            const avg = g.n ? g.sum / g.n : 0;
            return (
              <div className="ui-mini-bar" key={khoi}>
                <span>Khối {khoi}</span>
                <span className="track">
                  <span className="fill" style={{ width: `${avg * 10}%`, background: avg >= 6.5 ? "var(--color-primary)" : "var(--color-warning)" }} />
                </span>
                <strong>{g.n ? avg.toFixed(2) : "—"}</strong>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="ui-card-head">
          <div className="ui-card-title">Danh sách học sinh – Học kỳ {hocky}</div>
          <div className="ui-card-subtitle">ĐTB học kỳ là trung bình cộng ĐTB các môn đã có điểm</div>
        </div>
        <DataTable data={rows} columns={studentColumns} pageSize={8} unit="học sinh" emptyText="Chưa có dữ liệu." />
      </div>
    </>
  );
}

function exportSubject(rows, subjectName, hocky) {
  exportCsv(`bao-cao-mon-${subjectName}-HK${hocky}`, [
    { title: "Lớp", value: (r) => r.tenLop },
    { title: "Sĩ số", value: (r) => r.siSo },
    { title: "Số lượng đạt", value: (r) => r.soDat },
    { title: "Tỷ lệ đạt (%)", value: (r) => pct(r.soDat, r.siSo).toFixed(1) },
  ], rows);
}

function exportSemester(rows, hocky) {
  exportCsv(`bao-cao-hoc-ky-${hocky}`, [
    { title: "Học sinh", value: (r) => r.hoTen },
    { title: "Lớp", value: (r) => r.tenLop },
    { title: "ĐTB học kỳ", value: (r) => r.diemTbHk },
    { title: "Xếp loại", value: (r) => r.xepLoai },
  ], rows);
}
