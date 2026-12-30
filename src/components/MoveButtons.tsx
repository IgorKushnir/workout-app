type Props = {
  name: string;
  index: number;
  length: number;
  onMove: (by: -1 | 1) => void;
};

export function MoveButtons({ name, index, length, onMove }: Props) {
  return (
    <>
      <button type="button" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(-1)}>
        ↑
      </button>
      <button type="button" aria-label={`Move ${name} down`} disabled={index === length - 1} onClick={() => onMove(1)}>
        ↓
      </button>
    </>
  );
}
