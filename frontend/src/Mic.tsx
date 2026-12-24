export default function Mic() {
  return (
    <svg
      aria-label="Chrome studio microphone with lime cable"
      role="img"
      viewBox="0 0 550 540"
    >
      <defs>
        <linearGradient id="metal">
          {[
            "#171916",
            "#aaa",
            "#fff",
            "#666",
            "#191918",
            "#555",
            "#ddd",
            "#fff",
            "#393b35",
            "#151515",
          ].map((x, i) => (
            <stop key={i} offset={i / 9} stopColor={x} />
          ))}
        </linearGradient>
        <linearGradient id="shine" x2="0" y2="1">
          <stop stopColor="white" />
          <stop offset=".25" stopColor="#83847f" />
          <stop offset=".55" stopColor="#181917" />
          <stop offset=".87" stopColor="#b7b9b3" />
          <stop offset="1" stopColor="#111" />
        </linearGradient>
        <pattern id="mesh" width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill="#0d0e0d" />
          <path d="M0 0L5 5M0 5L5 0" stroke="#63665e" strokeWidth=".8" />
        </pattern>
      </defs>
      <g className="mic-wave" stroke="#cefa16" opacity=".65">
        {Array.from({ length: 89 }, (_, i) => {
          // Keep SVG attributes identical across server and browser math engines.
          const h =
            5 + Math.pow(Math.cos(i * 0.21), 4) * 65 * Math.sin(i * 0.036);
          return (
            <path
              style={{ animationDelay: `-${(i % 11) * 110}ms` }}
              key={i}
              d={`M${i * 6 + 10} ${(249 - h).toFixed(3)}v${(h * 2).toFixed(3)}`}
              strokeWidth="2"
            />
          );
        })}
      </g>
      <path
        d="M213 423C155 558 48 446 128 448S427 583 560 390"
        stroke="#cefa16"
        fill="none"
        strokeWidth="9"
      />
      <g transform="rotate(19 280 240)">
        <rect
          x="257"
          y="372"
          width="46"
          height="87"
          rx="11"
          fill="url(#metal)"
        />
        {[400, 408, 416, 424, 432, 440].map((y) => (
          <path
            key={y}
            stroke="#121212"
            strokeWidth="4"
            d={"M257 " + y + "h46"}
          />
        ))}
        <path
          d="M147 228V291Q147 380 244 380H316Q413 380 413 291V228"
          fill="none"
          stroke="url(#metal)"
          strokeWidth="21"
        />
        <rect
          x="174"
          y="42"
          width="212"
          height="301"
          rx="86"
          fill="url(#metal)"
          stroke="#adb0a8"
        />
        <rect
          x="183"
          y="52"
          width="194"
          height="281"
          rx="77"
          fill="url(#mesh)"
        />
        {Array.from({ length: 11 }, (_, i) => {
          const dx = Math.max(0, Math.abs(i - 5) - 3) ** 2 * 8;
          return (
            <rect
              style={{ animationDelay: `-${(i % 11) * 110}ms` }}
              key={i}
              x={175 + dx}
              width={210 - 2 * dx}
              y={71 + i * 23}
              height="12"
              rx="6"
              fill="url(#metal)"
              stroke="url(#shine)"
              strokeWidth="3"
            />
          );
        })}
        <rect
          x="263"
          y="44"
          width="34"
          height="296"
          rx="15"
          fill="url(#metal)"
        />
        <rect
          x="247"
          y="195"
          width="66"
          height="84"
          rx="22"
          fill="#101110"
          stroke="url(#shine)"
          strokeWidth="5"
        />
        <path
          d="M268 258v-40h15a12 12 0 0 1 0 24h-15"
          fill="none"
          stroke="#cefa16"
          strokeWidth="8"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle cx="294" cy="255" r="5" fill="#cefa16" />
        {[149, 411].map((x) => (
          <g key={x}>
            <circle cx={x} cy="242" r="25" fill="url(#shine)" />
            <circle cx={x} cy="242" r="18" fill="url(#metal)" />
            <circle cx={x} cy="242" r="9" fill="#141514" />
          </g>
        ))}
      </g>
    </svg>
  );
}
