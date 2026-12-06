export function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 560 440"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full drop-shadow-sm"
      aria-label="Community food sharing illustration"
    >
      <rect x="24" y="24" width="512" height="392" rx="36" fill="#ECFDF5" />
      <circle cx="458" cy="96" r="70" fill="#D1FAE5" />
      <circle cx="96" cy="346" r="64" fill="#A7F3D0" opacity="0.55" />

      {/* Center Food Crate Card */}
      <rect
        x="110"
        y="96"
        width="340"
        height="248"
        rx="24"
        fill="#FFFFFF"
        stroke="#A7F3D0"
        strokeWidth="3"
      />

      {/* Top badge inside illustration */}
      <rect x="136" y="122" width="144" height="30" rx="15" fill="#DCFCE7" />
      <circle cx="154" cy="137" r="6" fill="#16A34A" />
      <rect x="168" y="133" width="94" height="8" rx="4" fill="#15803D" />

      {/* Healthy bowl */}
      <ellipse cx="280" cy="288" rx="108" ry="14" fill="#065F46" opacity="0.08" />
      <path
        d="M188 226H372C372 266 334 286 280 286C226 286 188 266 188 226Z"
        fill="#10B981"
      />
      <rect x="176" y="216" width="208" height="14" rx="7" fill="#059669" />

      {/* Food items in bowl */}
      <circle cx="235" cy="204" r="24" fill="#EF4444" />
      <path d="M235 180C240 170 250 170 248 180" stroke="#16A34A" strokeWidth="4" strokeLinecap="round" />
      <circle cx="282" cy="196" r="26" fill="#F97316" />
      <circle cx="326" cy="206" r="22" fill="#22C55E" />
      <path
        d="M254 188C268 164 294 162 308 184"
        stroke="#FACC15"
        strokeWidth="10"
        strokeLinecap="round"
      />

      {/* Floating Card 1: Meals Saved */}
      <rect
        x="48"
        y="176"
        width="148"
        height="76"
        rx="18"
        fill="#FFFFFF"
        stroke="#D1FAE5"
        strokeWidth="2"
      />
      <circle cx="78" cy="214" r="18" fill="#DCFCE7" />
      <path
        d="M72 214L76 218L85 209"
        stroke="#16A34A"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="106" y="200" width="66" height="10" rx="5" fill="#0F172A" />
      <rect x="106" y="218" width="52" height="8" rx="4" fill="#64748B" />

      {/* Floating Card 2: Verified Pickup */}
      <rect
        x="368"
        y="62"
        width="156"
        height="78"
        rx="18"
        fill="#FFFFFF"
        stroke="#D1FAE5"
        strokeWidth="2"
      />
      <circle cx="398" cy="101" r="18" fill="#16A34A" />
      <path
        d="M398 92V101L404 105"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="426" y="88" width="76" height="10" rx="5" fill="#0F172A" />
      <rect x="426" y="106" width="56" height="8" rx="4" fill="#16A34A" />

      {/* Floating Leaf Accent */}
      <path
        d="M422 332C422 308 446 292 472 294C470 322 452 342 422 332Z"
        fill="#16A34A"
      />
      <path
        d="M424 330C436 318 450 310 464 302"
        stroke="#ECFDF5"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AwarenessIllustration() {
  return (
    <svg
      viewBox="0 0 480 340"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full"
      aria-label="Food waste awareness circular flow illustration"
    >
      <rect width="480" height="340" rx="28" fill="#F0FDF4" />
      <circle cx="240" cy="170" r="118" stroke="#86EFAC" strokeWidth="4" strokeDasharray="10 10" />
      <circle cx="240" cy="170" r="76" fill="#FFFFFF" stroke="#16A34A" strokeWidth="3" />

      {/* Heart + Leaf in center */}
      <path
        d="M240 198C240 198 206 176 206 154C206 142 216 134 226 134C233 134 238 138 240 142C242 138 247 134 254 134C264 134 274 142 274 154C274 176 240 198 240 198Z"
        fill="#16A34A"
      />

      {/* Orbit nodes */}
      <circle cx="240" cy="52" r="28" fill="#FFFFFF" stroke="#10B981" strokeWidth="3" />
      <rect x="228" y="42" width="24" height="20" rx="4" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" />

      <circle cx="358" cy="170" r="28" fill="#FFFFFF" stroke="#10B981" strokeWidth="3" />
      <path d="M348 170H368M358 160V180" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />

      <circle cx="240" cy="288" r="28" fill="#FFFFFF" stroke="#10B981" strokeWidth="3" />
      <circle cx="240" cy="288" r="10" fill="#16A34A" />

      <circle cx="122" cy="170" r="28" fill="#FFFFFF" stroke="#10B981" strokeWidth="3" />
      <path d="M113 170L119 176L131 164" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
