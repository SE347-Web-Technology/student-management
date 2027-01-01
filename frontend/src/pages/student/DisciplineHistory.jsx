import { DataTable } from "../../components/index.js";

export const disciplineTypes = [
  { value: "KHEN_THUONG", label: "Khen thưởng" },
  { value: "KY_LUAT", label: "Kỷ luật" },
];

const wrapText = (value) => (
  <span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{value}</span>
);

const columns = [
  {
    key: "loai",
    title: "Loại",
    render: (row) => (
      <span className={`badge ${row.loai === "KHEN_THUONG" ? "badge-success" : "badge-warning"}`}>
        {disciplineTypes.find(({ value }) => value === row.loai)?.label}
      </span>
    ),
  },
  { key: "noiDung", title: "Nội dung", render: (row) => wrapText(row.noiDung) },
  { key: "hinhThuc", title: "Hình thức", render: (row) => wrapText(row.hinhThuc) },
  { key: "ngayGhinhan", title: "Ngày ghi nhận", render: (row) => row.ngayGhinhan.split("-").reverse().join("/") },
];

export default function DisciplineHistory({ items }) {
  return (
    <div className="sv3-history">
      <DataTable data={items} emptyText="Chưa có ghi nhận" columns={columns} />
    </div>
  );
}
