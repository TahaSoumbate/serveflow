export function Field({
  name,
  value = "",
  type = "text",
  label = name,
}: {
  name: string;
  value?: string | number;
  type?: string;
  label?: string;
}) {
  return (
    <label>
      {label}
      {type === "area" ? (
        <textarea name={name} defaultValue={value} />
      ) : (
        <input type={type} name={name} defaultValue={value} />
      )}
    </label>
  );
}
export function Flag({ name, on }: { name: string; on: boolean }) {
  return (
    <label>
      <input name={name} type="checkbox" defaultChecked={on} /> {name}
    </label>
  );
}
