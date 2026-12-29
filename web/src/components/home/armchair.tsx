import { useTranslations } from 'next-intl';

/** A picture with its own colors, from dizajn/prototip/Fotelja.dc.html. Phones have no room for it. */
export function Armchair() {
  const t = useTranslations('Home');

  return (
    <svg
      viewBox="0 0 380 500"
      aria-hidden="true"
      className="hidden w-[300px] flex-none font-logo lg:block"
    >
      <path d="M252 96 H352 L378 466 H136 Z" fill="#FFC52E" opacity=".28" />
      <ellipse
        cx="176"
        cy="468"
        rx="172"
        ry="22"
        fill="#1C1730"
        opacity=".35"
      />
      <path d="M302 92 V462" stroke="#1C1730" strokeWidth="8" />
      <path d="M262 470 Q302 446 342 470Z" fill="#1C1730" />
      <path
        d="M276 22 H328 L354 98 H250Z"
        fill="#FFC52E"
        stroke="#1C1730"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M314 24 H328 L354 98 H330Z" fill="#E0A20F" />
      <path d="M332 98 V130" stroke="#1C1730" strokeWidth="3" />
      <circle
        cx="332"
        cy="134"
        r="5"
        fill="#CF3321"
        stroke="#1C1730"
        strokeWidth="3"
      />
      <path
        d="M70 440 L58 470 H74 L90 440Z M262 440 L278 470 H294 L282 440Z"
        fill="#6B3218"
        stroke="#1C1730"
        strokeWidth="3"
      />
      <path
        d="M62 400 V232 Q62 168 126 168 H226 Q290 168 290 232 V400Z"
        fill="#CF3321"
        stroke="#1C1730"
        strokeWidth="4"
      />
      <path
        d="M226 170 Q288 170 288 232 V398 H256 V232 Q256 180 226 170Z"
        fill="#9F2113"
      />
      <g fill="#1C1730">
        <circle cx="120" cy="222" r="5" />
        <circle cx="176" cy="212" r="5" />
        <circle cx="232" cy="222" r="5" />
        <circle cx="148" cy="262" r="5" />
        <circle cx="204" cy="262" r="5" />
      </g>
      <rect
        x="74"
        y="352"
        width="204"
        height="56"
        rx="18"
        fill="#E9604A"
        stroke="#1C1730"
        strokeWidth="4"
      />
      <rect
        x="52"
        y="400"
        width="248"
        height="46"
        rx="10"
        fill="#CF3321"
        stroke="#1C1730"
        strokeWidth="4"
      />
      <path
        d="M218 354 C250 350 258 322 240 316 C228 313 226 326 236 328"
        fill="none"
        stroke="#1C1730"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path
        d="M104 356 C100 316 136 300 176 302 C214 304 234 326 228 356Z"
        fill="#1C1730"
      />
      <path
        d="M98 348 C92 326 98 316 98 300 L112 312 H128 L142 300 C142 316 148 328 142 346 C136 360 104 360 98 348Z"
        fill="#1C1730"
        stroke="#CF3321"
        strokeWidth="3"
      />
      <path
        d="M106 332 q5 5 10 0 M124 332 q5 5 10 0"
        fill="none"
        stroke="#FFC52E"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M117 340 h6 l-3 4z" fill="#F6A8A0" />
      <path
        d="M168 312 q10 12 4 30 M192 316 q8 12 2 26"
        fill="none"
        stroke="#3A3358"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect
        x="28"
        y="304"
        width="56"
        height="140"
        rx="26"
        fill="#CF3321"
        stroke="#1C1730"
        strokeWidth="4"
      />
      <rect
        x="268"
        y="304"
        width="56"
        height="140"
        rx="26"
        fill="#CF3321"
        stroke="#1C1730"
        strokeWidth="4"
      />
      <path
        d="M304 306 Q322 310 322 332 V418 Q322 440 304 442Z"
        fill="#9F2113"
      />
      <g transform="translate(14 16) rotate(-7 58 300)">
        <path
          d="M2 304 Q30 284 58 300 Q86 284 116 304 V250 Q86 232 58 248 Q30 232 2 250Z"
          fill="#fff"
          stroke="#1C1730"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path d="M58 248 V300" stroke="#1C1730" strokeWidth="3" />
        <path
          d="M11 252 Q22 244 34 243 V262 Q22 262 11 269Z M39 243 Q46 243 51 246 V265 Q46 262 39 262Z M11 276 Q30 266 51 272 V289 Q30 283 11 293Z M65 246 Q84 238 106 252 V270 Q84 258 65 265Z M65 272 Q74 268 82 267 V286 Q74 286 65 290Z M88 267 Q98 269 106 275 V293 Q98 288 88 286Z"
          fill="#1C1730"
        />
        <circle cx="84" cy="254" r="5" fill="#fff" />
      </g>
      <path
        d="M54 92 Q54 66 92 66 H144 Q182 66 182 92 Q182 118 144 118 H134 L128 146 L112 118 H92 Q54 118 54 92Z"
        fill="#fff"
        stroke="#1C1730"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <text x="118" y="100" fontSize="23" textAnchor="middle" fill="#1C1730">
        {t('purr')}
      </text>
    </svg>
  );
}
