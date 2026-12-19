export function PositionPicker({ name, index, count, pending, move }: {
  name: string;
  index: number;
  count: number;
  pending: boolean;
  move: (position: number) => void;
}) {
  return (
    <select
      aria-label={`Position of ${name}`}
      className="h-11 shrink-0 cursor-pointer rounded-full bg-accent px-3 text-sm text-primary disabled:opacity-60"
      value={index}
      disabled={pending}
      onChange={(event) => move(Number(event.target.value))}
    >
      {Array.from({ length: count }, (_, i) => <option key={i} value={i}>Position {i + 1}</option>)}
    </select>
  );
}
