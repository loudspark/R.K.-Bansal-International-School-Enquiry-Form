export function SchoolCrest({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 132"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="R.K. Bansal International School Crest"
    >
      {/* Outer Shield */}
      <path
        d="M12 14 C38 8, 82 8, 108 14 L108 66 C108 94, 86 113, 60 124 C34 113, 12 94, 12 66 Z"
        fill="#ECEAE4"
        stroke="#1C1A17"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      {/* Inner Shield Hairline */}
      <path
        d="M20 21 C42 16, 78 16, 100 21 L100 66 C100 89, 82 105, 60 115 C38 105, 20 89, 20 66 Z"
        fill="none"
        stroke="#1C1A17"
        strokeWidth="1.5"
      />

      {/* Sunburst Rays */}
      <g stroke="#1C1A17" strokeWidth="1.6" strokeLinecap="round">
        <line x1="60" y1="24" x2="60" y2="33" />
        <line x1="46" y1="27" x2="50" y2="35" />
        <line x1="74" y1="27" x2="70" y2="35" />
        <line x1="34" y1="36" x2="41" y2="41" />
        <line x1="86" y1="36" x2="79" y2="41" />
        <line x1="28" y1="48" x2="36" y2="50" />
        <line x1="92" y1="48" x2="84" y2="50" />
        <line x1="53" y1="25" x2="55" y2="33" />
        <line x1="67" y1="25" x2="65" y2="33" />
        <line x1="39" y1="31" x2="45" y2="38" />
        <line x1="81" y1="31" x2="75" y2="38" />
      </g>

      {/* Rising Sun Dome */}
      <path
        d="M42 56 A18 18 0 0 1 78 56 Z"
        fill="#ECEAE4"
        stroke="#1C1A17"
        strokeWidth="2.2"
      />
      <path
        d="M48 56 A12 12 0 0 1 72 56"
        fill="none"
        stroke="#1C1A17"
        strokeWidth="1.4"
      />

      {/* Open Book */}
      <path
        d="M32 54 C42 51, 52 53, 60 59 C68 53, 78 51, 88 54 L88 78 C78 75, 68 77, 60 83 C52 77, 42 75, 32 78 Z"
        fill="#ECEAE4"
        stroke="#1C1A17"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <line x1="60" y1="59" x2="60" y2="83" stroke="#1C1A17" strokeWidth="2.2" />
      {/* Book page lines */}
      <path d="M37 60 C44 58, 51 60, 56 64" stroke="#1C1A17" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M37 66 C44 64, 51 66, 56 70" stroke="#1C1A17" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M37 72 C44 70, 51 72, 56 76" stroke="#1C1A17" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M83 60 C76 58, 69 60, 64 64" stroke="#1C1A17" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M83 66 C76 64, 69 66, 64 70" stroke="#1C1A17" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M83 72 C76 70, 69 72, 64 76" stroke="#1C1A17" strokeWidth="1.3" strokeLinecap="round" />

      {/* Ribbon Banner for Five Stars */}
      <path
        d="M27 83 C40 89, 80 89, 93 83 L89 96 C78 101, 42 101, 31 96 Z"
        fill="#ECEAE4"
        stroke="#1C1A17"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Five Stars */}
      {[39, 49.5, 60, 70.5, 81].map((cx, i) => {
        const cy = i === 2 ? 93 : i === 1 || i === 3 ? 92.4 : 91.2;
        return (
          <path
            key={cx}
            d={`M${cx} ${cy - 3.6} L${cx + 1.05} ${cy - 1.1} L${cx + 3.6} ${cy - 0.9} L${cx + 1.65} ${cy + 0.85} L${cx + 2.25} ${cy + 3.4} L${cx} ${cy + 2.0} L${cx - 2.25} ${cy + 3.4} L${cx - 1.65} ${cy + 0.85} L${cx - 3.6} ${cy - 0.9} L${cx - 1.05} ${cy - 1.1} Z`}
            fill="#1C1A17"
          />
        );
      })}
    </svg>
  );
}
