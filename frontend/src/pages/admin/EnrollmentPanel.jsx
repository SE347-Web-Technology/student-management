import { useMemo, useRef, useState } from "react";
import { Badge, Button, Icon, SelectField } from "../../components/index.js";
import { catalogService } from "../../services/catalogService.js";
import "./EnrollmentPanel.css";

const collator = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });
const normalize = (value) => String(value).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").trim();
const birthDate = (s) => s.ngaySinh?.slice(0, 10).split("-").reverse().join("/") || "—";
const sortOptions = [
  { value: "default", label: "Chưa có lớp trước" },
  { value: "asc", label: "Tên A → Z" },
  { value: "desc", label: "Tên Z → A" },
  { value: "id", label: "Mã học sinh" },
  { value: "class", label: "Lớp hiện tại" },
];

function byName(a, b) {
  const first = (s) => s.hoTen.trim().split(/\s+/).at(-1);
  return collator.compare(first(a), first(b)) || collator.compare(a.hoTen, b.hoTen);
}

function StudentName({ student }) {
  return (
    <span className="enroll-name">
      <strong>{student.hoTen}</strong>
      <small>#{student.id} · {birthDate(student)}</small>
    </span>
  );
}

export default function EnrollmentPanel({ item, members, students, classes, capacity, saving, setSaving, onVerify, onCancel }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("default");
  const [ids, setIds] = useState(new Set());
  const [showRoster, setShowRoster] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const [submitted, setSubmitted] = useState(null);
  const locked = saving || !!submitted;

  const candidates = useMemo(() => {
    const names = new Map(classes.map((c) => [Number(c.id), c.tenLop]));
    return students.filter((s) => Number(s.lopId) !== Number(item.id)).map((s) => ({
      ...s, id: Number(s.id), tenLop: s.lopId ? names.get(Number(s.lopId)) || s.tenLop || `#${s.lopId}` : "Chưa xếp lớp",
    }));
  }, [students, classes, item.id]);

  const selected = candidates.filter((s) => ids.has(s.id));
  const transfers = selected.filter((s) => s.lopId).length;
  const current = Math.max(Number(item.siSo), members.length);
  const projected = current + selected.length;
  const remaining = capacity - projected;
  const visible = useMemo(() => {
    const query = normalize(search);
    return candidates.filter((s) => {
      if (filter === "free" && s.lopId) return false;
      if (filter === "picked" && !ids.has(s.id)) return false;
      if (!["free", "picked", "all"].includes(filter) && String(s.lopId) !== filter) return false;
      return normalize(s.hoTen).includes(query) || `#${s.id}`.includes(query);
    }).sort((a, b) => {
      if (sort === "asc") return byName(a, b);
      if (sort === "desc") return byName(b, a);
      if (sort === "id") return a.id - b.id;
      if (sort === "class") return collator.compare(a.tenLop, b.tenLop) || byName(a, b);
      return Number(Boolean(a.lopId)) - Number(Boolean(b.lopId)) || byName(a, b);
    });
  }, [candidates, search, sort, filter, ids]);

  const unchecked = visible.filter((s) => !ids.has(s.id));
  const allChecked = visible.length > 0 && !unchecked.length;

  function toggle(list, checked) {
    const next = new Set(ids);
    for (const s of list) {
      if (checked) next.add(s.id);
      else next.delete(s.id);
    }
    setIds(next);
    setError("");
  }

  async function save() {
    if (pending.current || saving || (!submitted && (!selected.length || remaining < 0))) return;
    const batch = submitted ?? selected.map((s) => s.id);
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      if (!submitted) {
        const result = await catalogService.assignStudentsToClass(item.id, batch);
        if (result === false || result?.success === false) {
          throw new Error(result?.message || "Không xếp được học sinh.");
        }
        setSubmitted(batch);
      }
      // Nếu chỉ bước đọc lại bị lỗi, giữ danh sách và không gửi lại lệnh xếp lớp.
      const confirmed = await onVerify(batch);
      setSubmitted(null);
      if (confirmed) onCancel();
      else setError("Một số học sinh chưa có trong lớp. Kiểm tra danh sách còn chờ trước khi lưu lại.");
    } catch (err) {
      setError(err.message || "Không lưu được danh sách. Vui lòng thử lại.");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="enrollment">
      <div className="enroll-columns">
        <section className="enroll-current" aria-label="Danh sách lớp">
          <div className="enroll-summary">
            <div className="enroll-line">
              <h4>Lớp {item.tenLop}</h4>
              <Badge tone={remaining > 0 ? "blue" : "amber"}>{remaining > 0 ? `Còn ${remaining} chỗ` : "Đủ sĩ số"}</Badge>
            </div>
            <p>Chủ nhiệm · {item.tenGvcn || "Chưa phân công"}</p>
            <div className="enroll-meter" aria-hidden="true">
              <span style={{ width: `${100 * current / capacity}%` }} />
              <span style={{ width: `${100 * selected.length / capacity}%` }} />
            </div>
            <div className="enroll-line"><span>Hiện tại <b>{current}/{capacity}</b></span><span>Sau khi lưu <b>{projected}/{capacity}</b></span></div>
          </div>
          <button type="button" className="enroll-toggle" aria-expanded={showRoster}
            aria-controls="enroll-roster" onClick={() => setShowRoster(!showRoster)}>
            {showRoster ? "Thu gọn danh sách" : `Xem danh sách lớp (${members.length}) · Đã chọn ${selected.length}`}
            <Icon name={showRoster ? "chevronLeft" : "chevronRight"} size={16} />
          </button>
          <div id="enroll-roster" className="enroll-roster">
            {selected.length > 0 && (
              <>
                <h5>Chờ xếp lớp ({selected.length})</h5>
                {selected.map((s) => (
                  <div key={s.id} className="enroll-row pending">
                    <StudentName student={s} />
                    <small>{s.tenLop}</small>
                    <button className="ui-icon-btn" type="button" aria-label={`Bỏ chọn ${s.hoTen}`}
                      disabled={locked} onClick={() => toggle([s], false)}><Icon name="x" size={16} /></button>
                  </div>
                ))}
              </>
            )}
            <h5>Học sinh trong lớp ({members.length})</h5>
            {members.map((s, i) => (
              <div className="enroll-row" key={s.id}>
                <small>{i + 1}</small><StudentName student={s} />
              </div>
            ))}
            {!members.length && <p>Lớp chưa có học sinh.</p>}
          </div>
        </section>

        <section className="enroll-picker" aria-label="Chọn học sinh">
          <h4>Chọn học sinh</h4>
          <label className="enroll-search">
            <Icon name="search" size={17} />
            <input type="search" placeholder="Tìm theo họ tên hoặc mã học sinh" aria-label="Tìm học sinh"
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <div className="enroll-filters">
            <SelectField compact label="Lọc theo lớp" value={filter} onChange={(e) => setFilter(e.target.value)}
              options={[
                { value: "all", label: "Tất cả học sinh" },
                { value: "free", label: "Chưa xếp lớp" },
                { value: "picked", label: `Đã chọn (${selected.length})` },
                ...classes.filter((c) => c.id !== item.id).map((c) => ({ value: c.id, label: `Lớp ${c.tenLop}` })),
              ]} />
            <SelectField compact label="Sắp xếp" value={sort} options={sortOptions} onChange={(e) => setSort(e.target.value)} />
          </div>
          <div className="enroll-line enroll-bulk">
            <label title={unchecked.length > remaining ? "Số học sinh vượt quá chỗ trống. Hãy lọc thêm hoặc chọn từng em." : undefined}>
              <input type="checkbox" checked={allChecked}
                ref={(input) => { if (input) input.indeterminate = !allChecked && unchecked.length < visible.length; }}
                disabled={locked || !visible.length || unchecked.length > remaining}
                onChange={(e) => toggle(visible, e.target.checked)} />
              Chọn tất cả ({visible.length})
            </label>
            <button type="button" disabled={locked || !selected.length} onClick={() => toggle(selected, false)}>Bỏ chọn hết</button>
          </div>
          <div className="enroll-options" key={JSON.stringify([filter, sort, search])}>
            {visible.map((s) => (
              <label className="enroll-row" key={s.id}>
                <input type="checkbox" checked={ids.has(s.id)} aria-label={`Chọn ${s.hoTen} #${s.id}`}
                  disabled={locked || (!ids.has(s.id) && remaining <= 0)}
                  onChange={(e) => toggle([s], e.target.checked)} />
                <StudentName student={s} />
                <Badge tone={s.lopId ? "gray" : "green"}>{s.tenLop}</Badge>
              </label>
            ))}
            {!visible.length && <p>{candidates.length ? "Không có học sinh phù hợp." : "Không còn học sinh để xếp lớp."}</p>}
          </div>
        </section>
      </div>
      <div className="enroll-footer">
        <div aria-live="polite">
          <strong>Đã chọn {selected.length} học sinh</strong>
          {transfers > 0 && <p>{transfers} học sinh sẽ chuyển từ lớp hiện tại sang {item.tenLop}.</p>}
          {error && <p role="alert">{submitted && "Đã gửi yêu cầu xếp lớp nhưng chưa xác minh được. "}{error}</p>}
        </div>
        <div className="enroll-buttons">
          <Button variant="outline" disabled={saving} onClick={onCancel}>Hủy</Button>
          <Button icon="check" disabled={saving || (!submitted && (!selected.length || remaining < 0))} onClick={save}>
            {saving ? "Đang xử lý…" : submitted ? "Kiểm tra lại" : `Lưu (${selected.length})`}
          </Button>
        </div>
      </div>
    </div>
  );
}
