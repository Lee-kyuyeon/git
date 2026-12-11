/** Original, locally rendered bear trainer; decorative where adjacent copy supplies meaning. */
export function OwunMascot({ size = 112 }: { size?: number }) {
  return <svg className="owun-mascot" width={size} height={size} viewBox="0 0 160 160" aria-hidden="true">
    <ellipse cx="80" cy="145" rx="51" ry="7" fill="#d8b8ba" opacity=".28" />
    <circle cx="48" cy="38" r="17" fill="#c88f67" /><circle cx="112" cy="38" r="17" fill="#c88f67" />
    <circle cx="48" cy="38" r="9" fill="#f3bdaf" /><circle cx="112" cy="38" r="9" fill="#f3bdaf" />
    <ellipse cx="80" cy="91" rx="46" ry="51" fill="#e7b994" />
    <ellipse cx="80" cy="65" rx="43" ry="39" fill="#f1c8a3" />
    <ellipse cx="64" cy="68" rx="3.3" ry="4.2" fill="#533e3b" /><ellipse cx="96" cy="68" rx="3.3" ry="4.2" fill="#533e3b" />
    <ellipse cx="80" cy="78" rx="13" ry="10" fill="#ffead8" /><path d="M77 76q3-3 6 0-1 3-3 3t-3-3m3 3v2m0 0q-3 4-6 0m6 0q3 4 6 0" fill="#60443d" stroke="#60443d" strokeWidth="1.6" strokeLinecap="round" />
    <ellipse cx="53" cy="80" rx="7" ry="4" fill="#ed98a2" opacity=".6" /><ellipse cx="107" cy="80" rx="7" ry="4" fill="#ed98a2" opacity=".6" />
    <path d="M49 102q30 15 62 0l-6 27H55z" fill="#a9d9cb" /><path d="M65 105h30" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="43" cy="109" rx="12" ry="20" transform="rotate(35 43 109)" fill="#e7b994" /><ellipse cx="117" cy="109" rx="12" ry="20" transform="rotate(-35 117 109)" fill="#e7b994" />
    <ellipse cx="62" cy="137" rx="16" ry="9" fill="#cd9876" /><ellipse cx="98" cy="137" rx="16" ry="9" fill="#cd9876" />
    <path d="M28 116h104" stroke="#806d86" strokeWidth="6" strokeLinecap="round" /><path d="M25 106v20m-7-17v14m117-17v20m7-17v14" stroke="#806d86" strokeWidth="6" strokeLinecap="round" />
  </svg>;
}
