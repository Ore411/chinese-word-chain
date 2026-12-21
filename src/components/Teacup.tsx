export default function Teacup({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="62" cy="64" r="52" fill="rgba(0,0,0,0.3)" />
      <circle cx="60" cy="60" r="52" fill="#8d7f66" />
      <circle cx="60" cy="60" r="47" fill="#4a3c2c" />
      <circle cx="60" cy="60" r="38" fill="#d8c8a8" />
      <circle cx="60" cy="60" r="31" fill="#8a4b17" />
      <circle cx="60" cy="60" r="31" fill="none" stroke="#c98a3a" strokeWidth="3" opacity="0.7" />
      <path d="M42 48c7-10 20-13 30-8" fill="none" stroke="#f4dfae" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}
