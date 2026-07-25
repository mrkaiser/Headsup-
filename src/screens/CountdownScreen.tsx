interface Props {
  countdownMs: number;
}

export function CountdownScreen({ countdownMs }: Props) {
  // 3200ms -> "3", "2", "1", then "GO!" for the final fifth of a second.
  const remaining = Math.ceil((countdownMs - 200) / 1000);
  const label = remaining > 0 ? String(remaining) : 'GO!';

  return (
    <div className="play" data-testid="countdown">
      <span className="countdown">{label}</span>
    </div>
  );
}
