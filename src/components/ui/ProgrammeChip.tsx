/** A programme's name with its colour. The name is always shown, so colour is only an aid. */
export function ProgrammeChip({ name, colour }: { name: string; colour?: string }) {
  return (
    <span className="chip">
      {colour ? <i className="dot" style={{ background: colour }} aria-hidden="true" /> : null}
      {name}
    </span>
  );
}
