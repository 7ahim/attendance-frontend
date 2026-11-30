// The app logo: a rounded square with a check mark. The colour comes from the text colour
// (for example "text-brand-600"). It is decorative: the name "Attendance" is always written next to it.
// The browser-tab icon is the same drawing, saved as src/app/icon.svg.
export function Logo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className}>
      <rect width="32" height="32" rx="9" fill="currentColor" />
      <path
        d="M9 16.5l4.5 4.5L23 11"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}