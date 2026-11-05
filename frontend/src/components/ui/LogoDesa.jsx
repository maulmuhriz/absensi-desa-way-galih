export default function LogoDesa({ className = "w-10 h-10" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 100 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Outer shield container */}
      <path
        d="M50 4C78 4 92 14 92 34C92 78 50 114 50 114C50 114 8 78 8 34C8 14 22 4 50 4Z"
        fill="#ffffff"
        stroke="#15803d"
        strokeWidth="3"
      />
      {/* Top red header */}
      <path
        d="M20 18C30 10 70 10 80 18C86 28 86 36 86 36L14 36C14 36 14 28 20 18Z"
        fill="#dc2626"
      />
      <text
        x="50"
        y="26"
        textAnchor="middle"
        fontSize="6.5"
        fontWeight="bold"
        fill="#ffffff"
        letterSpacing="0.5"
      >
        LAMPUNG SELATAN
      </text>

      {/* Siger Lampung / Gold crown */}
      <path
        d="M26 44L34 52L50 38L66 52L74 44L72 58L28 58Z"
        fill="#eab308"
        stroke="#ca8a04"
        strokeWidth="1"
      />

      {/* Sky and Mountain */}
      <path
        d="M18 58H82C82 68 76 80 50 86C24 80 18 68 18 58Z"
        fill="#38bdf8"
      />
      <path
        d="M28 82L50 62L72 82Z"
        fill="#15803d"
      />

      {/* Coconut tree & ocean */}
      <circle cx="50" cy="74" r="3.5" fill="#ca8a04" />
      <path d="M49 74V84H51V74Z" fill="#78350f" />
      <path d="M43 72C46 68 49 73 49 73" stroke="#16a34a" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M57 72C54 68 51 73 51 73" stroke="#16a34a" strokeWidth="1.5" strokeLinecap="round" />

      {/* Bottom ribbon / Pita Khagom Mufakat */}
      <path
        d="M16 88C32 94 68 94 84 88C88 98 64 104 50 106C36 104 12 98 16 88Z"
        fill="#dc2626"
        stroke="#991b1b"
        strokeWidth="1"
      />
      <text
        x="50"
        y="99"
        textAnchor="middle"
        fontSize="5"
        fontWeight="bold"
        fill="#ffffff"
        letterSpacing="0.5"
      >
        KHAGOM MUFAKAT
      </text>
    </svg>
  );
}

