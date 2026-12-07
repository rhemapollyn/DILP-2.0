import type { TrackId } from "../../types/landing";

const ink = "#12325c";

/** Flat line-art illustration shown in each track card header. */
export function TrackArtwork({ id }: { id: TrackId }) {
  return (
    <svg viewBox="0 0 240 150" aria-hidden="true" focusable="false">
      {id === "frontend" && (
        <>
          <g
            fill="none"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <rect x="32" y="16" width="148" height="106" rx="12" fill="#ffffff" />
            <path d="M32 37h148" />
            <rect x="45" y="49" width="58" height="58" rx="8" fill="#f8bdb4" />
            <rect x="112" y="49" width="55" height="9" rx="4.5" fill="#bcd7f7" stroke="none" />
            <rect x="112" y="65" width="42" height="9" rx="4.5" fill="#dbe8fa" stroke="none" />
            <rect x="112" y="81" width="49" height="9" rx="4.5" fill="#dbe8fa" stroke="none" />
          </g>
          <g fill={ink}>
            <circle cx="46" cy="27" r="2.8" />
            <circle cx="56" cy="27" r="2.8" />
            <circle cx="66" cy="27" r="2.8" />
          </g>
          <rect
            x="146"
            y="92"
            width="64"
            height="44"
            rx="12"
            fill="#0846a0"
            stroke="#ffffff"
            strokeWidth="3"
          />
          <text
            x="178"
            y="121"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="15"
            fontWeight="700"
            fontFamily="Consolas, monospace"
          >
            {"</>"}
          </text>
        </>
      )}

      {id === "backend" && (
        <>
          <g
            fill="none"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <rect x="22" y="26" width="64" height="26" rx="6" fill="#ffffff" />
            <rect x="22" y="60" width="64" height="26" rx="6" fill="#ffffff" />
            <rect x="22" y="94" width="64" height="26" rx="6" fill="#ffffff" />
            <path d="M33 39h7M33 73h7M33 107h7" strokeWidth="3" />
          </g>
          <g fill="#0aa06e">
            <circle cx="76" cy="39" r="3.2" />
            <circle cx="76" cy="73" r="3.2" />
            <circle cx="76" cy="107" r="3.2" />
          </g>
          <g
            fill="none"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path
              d="M96 78v34a20 6 0 0 0 40 0V78"
              fill="#cdeadd"
            />
            <ellipse cx="116" cy="78" rx="20" ry="6" fill="#e6f6ee" />
            <path d="M96 96a20 6 0 0 0 40 0" />
            <rect
              x="150"
              y="26"
              width="68"
              height="34"
              rx="8"
              fill="#ffffff"
              strokeDasharray="6 5"
            />
            <path d="M116 66v-6h34v-6" strokeDasharray="6 5" />
          </g>
          <text
            x="184"
            y="49"
            textAnchor="middle"
            fill={ink}
            fontSize="13"
            fontWeight="800"
            fontFamily="Nunito, sans-serif"
          >
            APIs
          </text>
        </>
      )}

      {id === "data" && (
        <>
          <g
            fill="none"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <rect x="24" y="26" width="72" height="60" rx="8" fill="#ffffff" />
            <circle cx="60" cy="56" r="17" fill="#ffe08a" />
            <rect x="104" y="20" width="104" height="62" rx="8" fill="#ffffff" />
            <rect x="104" y="92" width="104" height="42" rx="8" fill="#ffffff" />
            <path d="M116 68l18-18 16 10 20-24 22 8" stroke="#0846a0" strokeWidth="2.8" />
          </g>
          <path d="M60 56V39a17 17 0 0 1 14.9 25.6z" fill="#0846a0" />
          <g fill="#ffc94a" stroke={ink} strokeWidth="2">
            <circle cx="134" cy="50" r="3.4" />
            <circle cx="150" cy="60" r="3.4" />
            <circle cx="170" cy="36" r="3.4" />
            <circle cx="192" cy="44" r="3.4" />
          </g>
          <g>
            <rect x="118" y="110" width="10" height="16" rx="2" fill="#bcd7f7" />
            <rect x="136" y="102" width="10" height="24" rx="2" fill="#0846a0" />
            <rect x="154" y="114" width="10" height="12" rx="2" fill="#ffc94a" />
            <rect x="172" y="106" width="10" height="20" rx="2" fill="#bcd7f7" />
            <rect x="190" y="98" width="10" height="28" rx="2" fill="#0846a0" />
          </g>
        </>
      )}

      {id === "product" && (
        <>
          <g
            fill="none"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <rect x="24" y="16" width="86" height="66" rx="10" fill="#ffffff" />
            <rect x="84" y="62" width="96" height="72" rx="10" fill="#ffffff" />
            <rect x="166" y="30" width="52" height="36" rx="10" fill="#ffffff" />
          </g>
          <g>
            <rect x="36" y="28" width="26" height="10" rx="4" fill="#f8bdb4" />
            <rect x="36" y="45" width="60" height="5" rx="2.5" fill="#dfe7f3" />
            <rect x="36" y="56" width="46" height="5" rx="2.5" fill="#dfe7f3" />
            <rect x="36" y="68" width="30" height="7" rx="3.5" fill="#0846a0" />
            <rect x="96" y="74" width="30" height="26" rx="6" fill="#bcd7f7" />
            <rect x="132" y="74" width="34" height="26" rx="6" fill="#f8bdb4" />
            <rect x="96" y="106" width="60" height="5" rx="2.5" fill="#dfe7f3" />
            <rect x="96" y="117" width="40" height="5" rx="2.5" fill="#dfe7f3" />
          </g>
          <text
            x="192"
            y="54"
            textAnchor="middle"
            fill={ink}
            fontSize="13"
            fontWeight="700"
            fontFamily="Consolas, monospace"
          >
            {"</>"}
          </text>
        </>
      )}

      {id === "cyber" && (
        <>
          <g
            fill="none"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path
              d="M130 20l38 14v34c0 30-20 50-38 56-18-6-38-26-38-56V34z"
              fill="#c6dcf6"
            />
            <path d="M40 42l52 8M32 94l60 8M58 124l46-14" strokeDasharray="5 5" />
            <path d="M172 50l30-8M188 100l26-4M176 128l20 8" strokeDasharray="5 5" />
          </g>
          <rect x="116" y="62" width="28" height="24" rx="5" fill="#0846a0" stroke={ink} strokeWidth="2.4" />
          <path
            d="M122 62v-7a8 8 0 0 1 16 0v7"
            fill="none"
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="130" cy="73" r="3.2" fill="#ffc94a" />
          <g fill="#ffffff" stroke={ink} strokeWidth="2.4">
            <circle cx="40" cy="42" r="8" />
            <circle cx="32" cy="94" r="7" />
            <circle cx="58" cy="124" r="6" />
            <circle cx="202" cy="50" r="8" />
            <circle cx="214" cy="96" r="6" />
            <circle cx="196" cy="136" r="5" />
          </g>
        </>
      )}
    </svg>
  );
}
