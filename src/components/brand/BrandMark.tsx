type Props = {
  size?: number;
  className?: string;
};

export function BrandMark({ size = 40, className }: Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      role="img"
      aria-label="Scribble"
      className={className}
    >
      <rect width="1024" height="1024" rx="220" fill="#FFFFFF" />
      <svg x="262" y="72" width="500" height="900" viewBox="0 0 200 420">
        <g fill="#000000">
          <path d="M112 26 C136 16 154 36 150 62 C148 82 138 96 128 104 C133 84 131 66 119 52 Z" />
          <ellipse cx="100" cy="45" rx="20" ry="25" />
          <path d="M93 64 L107 64 L109 86 L91 86 Z" />
          <path d="M74 86 C86 82 114 82 126 86 C134 89 136 98 134 110 C131 130 124 150 121 170 C122 190 133 202 134 220 L66 220 C67 202 78 190 79 170 C76 150 69 130 66 110 C64 98 66 89 74 86 Z" />
          <path d="M70 88 C58 92 53 104 51 120 C48 150 45 180 44 205 C43 218 42 228 45 236 C48 242 54 240 54 232 C55 220 55 208 57 196 C60 170 63 145 67 122 Z" />
          <path d="M128 88 C140 90 146 100 148 112 C152 128 160 142 164 156 C167 166 162 172 154 176 C146 182 140 192 136 206 L126 204 C130 190 138 176 148 166 C150 160 146 150 142 140 C138 130 134 120 132 112 Z" />
          <path d="M66 214 L102 214 L98 260 C96 300 94 330 93 360 C92 380 92 395 93 404 L95 412 L70 412 C74 406 77 400 77 392 C76 360 72 330 70 300 C67 270 64 240 66 214 Z" />
          <path d="M98 214 L134 214 C136 240 134 270 131 300 C129 330 130 360 131 390 C132 398 136 404 142 412 L114 412 L115 404 C114 395 113 380 112 360 C110 330 106 300 104 262 Z" />
        </g>
      </svg>
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <BrandMark size={28} />
      <span className="wordmark-text font-sans text-xl font-semibold tracking-tight text-ink">
        Scribble
      </span>
    </span>
  );
}
