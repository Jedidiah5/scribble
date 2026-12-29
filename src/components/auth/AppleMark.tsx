/** Apple logo mark. Inline SVG so the login screen needs no image host. */
export function AppleMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      focusable="false"
      fill="currentColor"
    >
      <path d="M16.37 12.63c.03 3.02 2.65 4.03 2.68 4.04-.02.07-.42 1.44-1.38 2.85-.83 1.22-1.7 2.43-3.06 2.46-1.34.03-1.77-.79-3.3-.79-1.53 0-2.01.77-3.27.82-1.31.05-2.31-1.32-3.15-2.53-1.72-2.48-3.03-7.01-1.27-10.07.87-1.52 2.43-2.48 4.12-2.51 1.29-.02 2.5.87 3.3.87.79 0 2.28-1.07 3.84-.91.65.03 2.48.26 3.65 1.98-.09.06-2.18 1.27-2.16 3.79zM14.5 4.8c.7-.85 1.17-2.03 1.04-3.2-1.01.04-2.23.67-2.95 1.52-.65.75-1.22 1.95-1.07 3.1 1.12.09 2.27-.57 2.98-1.42z" />
    </svg>
  );
}
