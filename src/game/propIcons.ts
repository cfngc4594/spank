import { PropId } from './props';

/**
 * Crisp custom vector SVG icons for all 8 props.
 * True alpha transparency — eliminates Android / WeChat WebView white-box bitmap emoji bugs
 * and matches the exact color palette of our 3D prop models!
 */
export const PROP_ICON_SVGS: Record<PropId, string> = {
  hand: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12.5 19V8.5a2 2 0 0 1 4 0V15h1V6.5a2 2 0 0 1 4 0V15h1V8a2 2 0 0 1 4 0v9h1v-5.5a2 2 0 0 1 4 0V22c0 5.5-4.3 9.5-9.8 9.5h-2.4c-3.8 0-6.8-2.1-8.5-5.5l-3-5.8a2 2 0 0 1 3.5-1.9l1.2 1.7Z" fill="#FFCA9E" stroke="#C97A4B" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M16.5 15v2.5M21.5 15v2.5M26.5 17v1.8" stroke="#C97A4B" stroke-width="1.3" stroke-linecap="round"/>
  </svg>`,

  slipper: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <g transform="rotate(-24 18 18)">
      <rect x="10.5" y="4" width="15" height="28" rx="7.5" fill="#29B6F6" stroke="#0277BD" stroke-width="1.6"/>
      <rect x="12.8" y="6.5" width="10.4" height="23" rx="5.2" fill="#E1F5FE"/>
      <path d="M11 19.5c2.2-5 5-8.5 7-8.5s4.8 3.5 7 8.5" stroke="#FF6B2B" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="18" cy="11.2" r="1.9" fill="#FF6B2B"/>
    </g>
  </svg>`,

  pan: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M23 23l8 8" stroke="#8D4E2A" stroke-width="4" stroke-linecap="round"/>
    <circle cx="15.5" cy="15.5" r="10.5" fill="#373B44" stroke="#1E2026" stroke-width="1.8"/>
    <circle cx="15.5" cy="15.5" r="7.5" fill="#252830"/>
    <path d="M11 12.5a5.5 5.5 0 0 1 6.5-2" stroke="#6E7687" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`,

  chicken: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M15 9c0-2.5 1.5-4.2 3-4.2s2.2 1 2.2 2c1.2-.5 2.5.3 2.5 1.7 0 1-.6 1.8-1.5 2H15V9Z" fill="#E53935"/>
    <path d="M12.5 15.5c0-4 2.4-6.8 5.8-6.8s5.7 2.8 5.7 6.8c0 2.5-1.1 4.4-2.2 5.6.9 1.6 1.5 3.6 1.5 5.7 0 2.6-2.2 4.4-5 4.4s-5-1.8-5-4.4c0-2.1.6-4.1 1.5-5.7-1.1-1.2-2.3-3.1-2.3-5.6Z" fill="#FFD426" stroke="#C99700" stroke-width="1.5"/>
    <circle cx="16.2" cy="14" r="2.3" fill="#FFFFFF"/>
    <circle cx="16.6" cy="14" r="1.1" fill="#181312"/>
    <circle cx="20.8" cy="14" r="2.3" fill="#FFFFFF"/>
    <circle cx="20.4" cy="14" r="1.1" fill="#181312"/>
    <ellipse cx="18.5" cy="18.5" rx="2.6" ry="3.2" fill="#E53935" stroke="#FF6D1C" stroke-width="1.4"/>
  </svg>`,

  duster: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 28l9-9" stroke="#C68B45" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M15.5 21.5l3-3" stroke="#D83232" stroke-width="3.6" stroke-linecap="round"/>
    <ellipse cx="22.5" cy="13.5" rx="8.5" ry="5.5" transform="rotate(-45 22.5 13.5)" fill="#FF7043"/>
    <ellipse cx="23.5" cy="12.5" rx="6.5" ry="4" transform="rotate(-45 23.5 12.5)" fill="#FFB703"/>
    <ellipse cx="20.5" cy="15.5" rx="4.5" ry="2.8" transform="rotate(-45 20.5 15.5)" fill="#FFE082"/>
  </svg>`,

  hammer: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <g transform="rotate(-32 18 18)">
      <rect x="16" y="16" width="4.4" height="15" rx="2.2" fill="#FFD626" stroke="#C49000" stroke-width="1.3"/>
      <rect x="8" y="6.5" width="20" height="10.5" rx="3" fill="#F43636" stroke="#B71C1C" stroke-width="1.4"/>
      <rect x="6.5" y="5.8" width="3.8" height="12" rx="1.8" fill="#FFD626" stroke="#C49000" stroke-width="1.2"/>
      <rect x="25.7" y="5.8" width="3.8" height="12" rx="1.8" fill="#FFD626" stroke="#C49000" stroke-width="1.2"/>
      <path d="M14 7v9.5M18 7v9.5M22 7v9.5" stroke="#FFD626" stroke-width="1.8"/>
    </g>
  </svg>`,

  keyboard: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3.5" y="10" width="29" height="16" rx="3.2" fill="#2E3240" stroke="#181A22" stroke-width="1.5"/>
    <rect x="6" y="12.8" width="3.4" height="3" rx="0.7" fill="#FF6229"/>
    <rect x="10.6" y="12.8" width="3.4" height="3" rx="0.7" fill="#F1F0EA"/>
    <rect x="15.2" y="12.8" width="3.4" height="3" rx="0.7" fill="#F1F0EA"/>
    <rect x="19.8" y="12.8" width="3.4" height="3" rx="0.7" fill="#F1F0EA"/>
    <rect x="24.4" y="12.8" width="5.4" height="3" rx="0.7" fill="#6C758C"/>
    <rect x="6" y="17" width="4.5" height="3" rx="0.7" fill="#6C758C"/>
    <rect x="11.7" y="17" width="3.4" height="3" rx="0.7" fill="#F1F0EA"/>
    <rect x="16.3" y="17" width="3.4" height="3" rx="0.7" fill="#F1F0EA"/>
    <rect x="20.9" y="17" width="3.4" height="3" rx="0.7" fill="#F1F0EA"/>
    <rect x="25.5" y="17" width="4.3" height="3" rx="0.7" fill="#FF6229"/>
    <rect x="11" y="21.2" width="14" height="2.8" rx="0.8" fill="#FF6229"/>
  </svg>`,

  fish: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <g transform="rotate(-24 18 18)">
      <path d="M6 18l5-4.5v9L6 18Z" fill="#4FC3F7" stroke="#0277BD" stroke-width="1.4" stroke-linejoin="round"/>
      <ellipse cx="20.5" cy="18" rx="10.5" ry="6" fill="#6EC3E8" stroke="#0277BD" stroke-width="1.5"/>
      <path d="M13 20.5c3.5 2.2 10.5 2.2 14.5-.2" stroke="#E1F5FE" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="26" cy="16.4" r="2.2" fill="#FFFFFF"/>
      <circle cx="26.5" cy="16.4" r="1.1" fill="#181312"/>
      <polygon points="18,11.5 21,9 22,12.5" fill="#B3E5FC"/>
    </g>
  </svg>`,
};
