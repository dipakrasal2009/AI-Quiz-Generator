export default function ScoreProgressRing({ percentage = 0, size = 148, strokeWidth = 12 }) {
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const getStrokeColor = () => {
    if (clamped >= 80) return '#10b981';
    if (clamped >= 60) return '#22d3ee';
    if (clamped >= 40) return '#f59e0b';
    return '#f43f5e';
  };

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 transform">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={getStrokeColor()}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-extrabold tracking-tight text-white">{clamped.toFixed(0)}%</span>
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Accuracy</span>
      </div>
    </div>
  );
}
