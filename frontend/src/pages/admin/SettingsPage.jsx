import { useEffect, useMemo, useState } from "react";
import { Button, InputField, Toast } from "../../components/index.js";
import { catalogService } from "../../services/catalogService.js";
import { authService } from "../../services/authService.js";

const DEFAULT_RULES = { tuoiToiThieu: 15, tuoiToiDa: 20, siSoToiDa: 40, diemDatMon: 5.0 };
const LABELS = {
  tuoiToiThieu: "Tuổi tối thiểu",
  tuoiToiDa: "Tuổi tối đa",
  siSoToiDa: "Sĩ số tối đa",
  diemDatMon: "Điểm đạt môn",
};

function validate(r) {
  const e = {};
  const isInt = (v) => Number.isInteger(Number(v));
  if (r.tuoiToiThieu === "" || !isInt(r.tuoiToiThieu) || r.tuoiToiThieu < 10 || r.tuoiToiThieu > 25)
    e.tuoiToiThieu = "Nhập số nguyên từ 10 đến 25.";
  if (r.tuoiToiDa === "" || !isInt(r.tuoiToiDa) || r.tuoiToiDa < 10 || r.tuoiToiDa > 25)
    e.tuoiToiDa = "Nhập số nguyên từ 10 đến 25.";
  else if (!e.tuoiToiThieu && Number(r.tuoiToiDa) <= Number(r.tuoiToiThieu))
    e.tuoiToiDa = `Phải lớn hơn tuổi tối thiểu (${r.tuoiToiThieu}).`;
  if (r.siSoToiDa === "" || !isInt(r.siSoToiDa) || r.siSoToiDa < 1 || r.siSoToiDa > 60)
    e.siSoToiDa = "Nhập số nguyên từ 1 đến 60.";
  if (r.diemDatMon === "" || r.diemDatMon < 0 || r.diemDatMon > 10 || Math.round(r.diemDatMon * 2) !== r.diemDatMon * 2)
    e.diemDatMon = "Nhập điểm từ 0 đến 10, bước 0.5.";
  return e;
}

const toNum = (v) => (v === "" ? "" : Number(v));

export default function SettingsPage() {
  const [saved, setSaved] = useState(DEFAULT_RULES);
  const [form, setForm] = useState(DEFAULT_RULES);
  const [history, setHistory] = useState([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "success" });

  useEffect(() => {
    catalogService.getRules().then((r) => {
      setSaved(r);
      setForm(r);
    });
  }, []);

  const errors = useMemo(() => validate(form), [form]);
  const changedKeys = Object.keys(LABELS).filter((k) => Number(form[k]) !== Number(saved[k]));
  const canSave = changedKeys.length > 0 && Object.keys(errors).length === 0 && !saving;

  const set = (key) => (e) => setForm({ ...form, [key]: toNum(e.target.value) });

  const handleSave = async (e) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    try {
      const result = await catalogService.updateRules(form);
      const user = authService.getCurrentUser();
      const changes = changedKeys.map((k) => `${LABELS[k]}: ${saved[k]} → ${form[k]}`).join("; ");
      setHistory((h) => [
        { at: new Date().toLocaleString("vi-VN"), by: user?.fullName?.replace(/\(.*?\)/g, "").trim() || "Giáo vụ", changes },
        ...h,
      ]);
      setSaved(result);
      setForm(result);
      setToast({ message: "Đã cập nhật quy định học vụ thành công.", type: "success" });
    } catch (err) {
      setToast({ message: err.message || "Không thể lưu cấu hình.", type: "danger" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ui-stack">
      <Toast
        message={toast.message}
        type={toast.type}
        title={toast.type === "success" ? "Lưu thành công" : undefined}
        onClose={() => setToast({ message: "", type: "success" })}
      />

      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Cấu hình quy định học vụ (A14)</h1>
          <p className="page-subtitle">
            Thiết lập giới hạn độ tuổi, sĩ số tối đa và ngưỡng điểm đạt môn áp dụng toàn trường
          </p>
        </div>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <Button variant="ghost" icon="rotate" onClick={() => setForm(DEFAULT_RULES)}>
            Khôi phục mặc định
          </Button>
          <Button type="submit" form="rules-form" disabled={!canSave}>
            {saving ? "Đang lưu..." : "Lưu cấu hình"}
          </Button>
        </div>
      </div>

      <div className="ui-row-split">
        <form id="rules-form" className="card" onSubmit={handleSave} noValidate>
          <div className="ui-form-group">
            <div className="ui-form-group-title">Quy định tiếp nhận học sinh</div>
            <div className="ui-form-group-desc">Áp dụng khi tiếp nhận hồ sơ (A03) – kiểm tra độ tuổi của học sinh</div>
            <div className="ui-form-grid">
              <InputField label="Tuổi tối thiểu" type="number" min={10} max={25} value={form.tuoiToiThieu} onChange={set("tuoiToiThieu")} error={errors.tuoiToiThieu} />
              <InputField label="Tuổi tối đa" type="number" min={10} max={25} value={form.tuoiToiDa} onChange={set("tuoiToiDa")} error={errors.tuoiToiDa} />
            </div>
          </div>

          <div className="ui-form-group">
            <div className="ui-form-group-title">Quy định lớp học</div>
            <div className="ui-form-group-desc">Áp dụng khi tạo lớp và xếp học sinh vào lớp (A06–A08)</div>
            <div className="ui-form-grid">
              <InputField label="Sĩ số lớp tối đa" type="number" min={1} max={60} value={form.siSoToiDa} onChange={set("siSoToiDa")} error={errors.siSoToiDa} />
              <InputField label="Số khối lớp" value="3 (Khối 10, 11, 12)" disabled readOnly hint="Cố định theo chương trình THPT" />
            </div>
          </div>

          <div className="ui-form-group">
            <div className="ui-form-group-title">Quy định điểm</div>
            <div className="ui-form-group-desc">Áp dụng khi tính điểm trung bình và lập báo cáo (A10–A13)</div>
            <div className="ui-form-grid">
              <InputField label="Điểm đạt môn" type="number" min={0} max={10} step={0.5} value={form.diemDatMon} onChange={set("diemDatMon")} error={errors.diemDatMon} />
              <InputField label="Thang điểm" value="0 – 10" disabled readOnly />
            </div>
          </div>
        </form>

        <div className="card">
          <div className="ui-card-head">
            <div className="ui-card-title">Quy định đang áp dụng</div>
            <div className="ui-card-subtitle">Năm học 2026 – 2027</div>
          </div>
          <div className="ui-kv"><span>Độ tuổi tiếp nhận</span><span>{saved.tuoiToiThieu} – {saved.tuoiToiDa} tuổi</span></div>
          <div className="ui-kv"><span>Sĩ số tối đa</span><span>{saved.siSoToiDa} học sinh / lớp</span></div>
          <div className="ui-kv"><span>Điểm đạt môn</span><span>≥ {Number(saved.diemDatMon).toFixed(1)}</span></div>
          <div className="ui-kv"><span>Số khối lớp</span><span>3 khối</span></div>

          <hr className="ui-divider" />
          <div className="ui-card-title" style={{ fontSize: "0.875rem", marginBottom: 8 }}>Lịch sử thay đổi</div>
          {history.length === 0 ? (
            <p className="text-muted" style={{ fontSize: "0.8125rem" }}>Chưa có thay đổi nào trong phiên làm việc này.</p>
          ) : (
            history.map((h, i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div style={{ fontSize: "0.8125rem", fontWeight: 500 }}>{h.changes}</div>
                <div className="text-muted" style={{ fontSize: "0.75rem" }}>{h.at} • {h.by}</div>
              </div>
            ))
          )}

          <div className="ui-note" style={{ marginTop: 16 }}>
            Lưu ý: quy định mới chỉ áp dụng cho các thao tác sau khi lưu, không tự động sửa dữ liệu đã nhập trước đó.
          </div>
        </div>
      </div>
    </div>
  );
}
