import { SelectField } from "../../components/index.js";

const semesters = [1, 2].map((value) => ({ value, label: `Học kỳ ${value}` }));

export default function SemesterSelect({ value, onChange }) {
  return (
    <SelectField label="Học kỳ" value={value} options={semesters}
      onChange={(event) => onChange(Number(event.target.value))} />
  );
}
