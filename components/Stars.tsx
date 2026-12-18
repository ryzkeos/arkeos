type Props = { value: number; size?: number; label?: string };

const STAR = "M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z";

export default function Stars({ value, size = 16, label }: Props) {
  const filled = Math.round(Math.min(5, Math.max(0, value)));
  return (
    <span className="stars" role="img" aria-label={label ?? `${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} className={n <= filled ? "stars__on" : "stars__off"} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
}
