// Gramathu Kalam — Cinematic Golden-Hour Editorial Artwork
// Monotonic per-call instance IDs guarantee zero SVG <defs> gradient collisions across views.

let svgInstance = 0;
function nextUid(prefix) {
  return `${prefix}-${++svgInstance}`;
}

export function getHeroBannerSVG() {
  const uid = nextUid('hb');
  return `
    <svg class="hero-art" viewBox="0 0 400 220" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="${uid}-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1E3A2C"/>
          <stop offset="45%" stop-color="#8C5432"/>
          <stop offset="80%" stop-color="#E6A34A"/>
          <stop offset="100%" stop-color="#F7D98B"/>
        </linearGradient>
        <radialGradient id="${uid}-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFF7D1"/>
          <stop offset="45%" stop-color="#F4B24A"/>
          <stop offset="100%" stop-color="#B85D32" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${uid}-pot" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#C96A3B"/>
          <stop offset="55%" stop-color="#8C4223"/>
          <stop offset="100%" stop-color="#4A1F10"/>
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#${uid}-sky)"/>
      <circle cx="304" cy="78" r="88" fill="url(#${uid}-sun)" opacity="0.85"/>
      <circle cx="304" cy="78" r="30" fill="#FFE7A0"/>
      <!-- Sunbeams -->
      <polygon points="304,78 40,0 130,0" fill="#FFE394" opacity="0.1"/>
      <polygon points="304,78 180,0 245,0" fill="#FFE394" opacity="0.12"/>
      <!-- Layered moody hills -->
      <path d="M0 154 Q100 120 210 144 T400 128 L400 220 L0 220 Z" fill="#3B5C41"/>
      <path d="M0 166 Q125 138 250 158 T400 150 L400 220 L0 220 Z" fill="#1C3626"/>
      <!-- Curved sugarcane silhouette with golden rim light -->
      <path d="M84 156 C79 112 72 62 79 26" stroke="#182D20" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M83 156 C78 112 71 62 78 26" stroke="#E4B15C" stroke-width="1.2" stroke-linecap="round" opacity="0.55"/>
      <path d="M79 26 C64 26 52 38 46 56" stroke="#1D3828" stroke-width="4" stroke-linecap="round"/>
      <path d="M79 26 C98 20 116 28 128 40" stroke="#1D3828" stroke-width="3.6" stroke-linecap="round"/>
      <!-- Steam wisps -->
      <path d="M180 48 Q174 36 184 24" stroke="#FFEBB3" stroke-width="2.6" stroke-linecap="round" opacity="0.55"/>
      <path d="M198 42 Q206 30 198 16" stroke="#FFEBB3" stroke-width="2.6" stroke-linecap="round" opacity="0.45"/>
      <!-- Pongal clay pot -->
      <g transform="translate(152, 58)">
        <path d="M16 32 C12 18 22 10 34 14 C40 4 56 4 62 14 C74 10 84 18 80 32 Z" fill="#FFFDF5"/>
        <ellipse cx="48" cy="30" rx="34" ry="8" fill="#F5E6C4"/>
        <path d="M14 34 C4 58 8 92 48 92 C88 92 92 58 82 34 Z" fill="url(#${uid}-pot)"/>
        <rect x="12" y="29" width="72" height="10" rx="5" fill="#B85C32"/>
        <circle cx="28" cy="60" r="3" fill="#FFF4D8"/>
        <circle cx="38" cy="63" r="3" fill="#FFF4D8"/>
        <circle cx="48" cy="64" r="3" fill="#FFF4D8"/>
        <circle cx="58" cy="63" r="3" fill="#FFF4D8"/>
        <circle cx="68" cy="60" r="3" fill="#FFF4D8"/>
        <path d="M31 35 C30 43 37 45 38 38 C39 48 47 50 48 40 C50 45 56 43 56 36" fill="#FFFDF5"/>
      </g>
    </svg>
  `;
}

// Cinematic Metallic-Gold Framed Vendor Logos (12 unique seller crests)
export function getVendorLogoSVG(vendorId) {
  const uid = nextUid(`vl-${vendorId}`);
  const themes = {
    'farm-collective': ['#173628', '#3F6A47', '#E7B957', 'FC'],
    'fruit-farm': ['#3B1F16', '#8A3F1F', '#F4C155', 'FF'],
    'grocery-seller': ['#2D2118', '#6B4828', '#E2AE49', 'GS'],
    'hill-apiary': ['#241D0F', '#6B4C16', '#F9C94A', 'HA'],
    'nut-seller': ['#2F1C14', '#704124', '#E8BD6C', 'NS'],
    'poultry-farm': ['#1D2E2A', '#476A58', '#F2B862', 'PF'],
    'spice-seller': ['#361812', '#8B3318', '#F5B82E', 'SS'],
    'vegetable-grower': ['#132E1C', '#2E6937', '#D9C25A', 'VG'],
    'village-artisan': ['#2E1C16', '#7A3E25', '#DFAC64', 'VA'],
    'village-farm': ['#1B182C', '#45355B', '#E9C46A', 'VF'],
    'village-kitchen': ['#311E13', '#7C4B23', '#F3BE50', 'VK'],
    'nursery-farm': ['#112E1E', '#2D6B42', '#D8E36E', 'NF'],
    'handloom-weavers': ['#2B1424', '#7C2948', '#F4C86A', 'HW'],
    'toy-artisans': ['#2B1A12', '#824626', '#F4C44E', 'TA'],
    'clay-potters': ['#2A160F', '#8A3F22', '#F2B862', 'CP'],
    'wood-craftsmen': ['#24170E', '#6B4222', '#E8BD6C', 'WC'],
    tewarys: ['#2E1624', '#7C2C4E', '#F8D37E', 'TW'],
  };
  const [bgDark, bgWarm, accent, mono] = themes[vendorId] || ['#183126', '#3A6147', '#E8BA54', 'GK'];

  let emblem = '';
  switch (vendorId) {
    case 'farm-collective':
      emblem = `<path d="M60 88V34" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
        <g fill="${accent}">
          <ellipse cx="47" cy="46" rx="10" ry="4.5" transform="rotate(34 47 46)"/>
          <ellipse cx="73" cy="46" rx="10" ry="4.5" transform="rotate(-34 73 46)"/>
          <ellipse cx="46" cy="59" rx="10.5" ry="4.8" transform="rotate(32 46 59)"/>
          <ellipse cx="74" cy="59" rx="10.5" ry="4.8" transform="rotate(-32 74 59)"/>
          <ellipse cx="48" cy="72" rx="9" ry="4.2" transform="rotate(28 48 72)"/>
          <ellipse cx="72" cy="72" rx="9" ry="4.2" transform="rotate(-28 72 72)"/>
          <ellipse cx="60" cy="31" rx="5" ry="8"/>
        </g>`;
      break;
    case 'fruit-farm':
      emblem = `<ellipse cx="64" cy="64" rx="22" ry="18" transform="rotate(-24 64 64)" fill="#F09B2D"/>
        <path d="M36 74 C28 52 44 38 56 46 C50 60 50 74 54 84 Z" fill="#F4D348"/>
        <path d="M68 42 C72 32 84 30 88 38 C80 42 74 44 68 42 Z" fill="#7AB356"/>
        <circle cx="52" cy="74" r="10" fill="#7CA846"/>`;
      break;
    case 'grocery-seller':
      emblem = `<path d="M60 32v50M36 44h48" stroke="${accent}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M36 44L26 68h20L36 44Z" stroke="${accent}" stroke-width="2" fill="${accent}" fill-opacity="0.22"/>
        <path d="M84 44L74 68h20L84 44Z" stroke="${accent}" stroke-width="2" fill="${accent}" fill-opacity="0.22"/>
        <path d="M44 82h32" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>`;
      break;
    case 'hill-apiary':
      emblem = `<g stroke="${accent}" stroke-width="2.6" fill="${accent}" fill-opacity="0.28">
        <polygon points="60,30 74,38 74,54 60,62 46,54 46,38"/>
        <polygon points="46,54 60,62 60,78 46,86 32,78 32,62"/>
        <polygon points="74,54 88,62 88,78 74,86 60,78 60,62"/>
      </g><circle cx="60" cy="46" r="4.5" fill="#FFF3C2"/>`;
      break;
    case 'nut-seller':
      emblem = `<path d="M42 72 C28 58 34 36 52 38 C64 40 60 56 50 58 C56 64 52 76 42 72 Z" fill="#F2DEB0"/>
        <path d="M78 72 C92 58 86 36 68 38 C56 40 60 56 70 58 C64 64 68 76 78 72 Z" fill="#C97F3A"/>
        <path d="M44 82 L60 72 L76 82 Z" fill="${accent}"/>`;
      break;
    case 'poultry-farm':
      emblem = `<circle cx="60" cy="54" r="24" fill="${accent}" opacity="0.2"/>
        <ellipse cx="49" cy="60" rx="11" ry="15" transform="rotate(-12 49 60)" fill="#EFA86E"/>
        <ellipse cx="70" cy="59" rx="11" ry="15" transform="rotate(14 70 59)" fill="#F7DEC4"/>
        <path d="M32 72 C42 86 78 86 88 72 Z" fill="#B5683E"/>`;
      break;
    case 'spice-seller':
      emblem = `<rect x="52" y="28" width="16" height="8" rx="2.5" fill="#E3B35C"/>
        <path d="M50 36h20l3 14c7 5 9 12 9 20 0 11-7 16-22 16s-22-5-22-16c0-8 2-15 9-20l3-14Z" fill="#E6A928"/>
        <ellipse cx="60" cy="66" rx="16" ry="6" fill="#FFF3C8" opacity="0.38"/>
        <circle cx="80" cy="78" r="9" fill="#B83B26"/>`;
      break;
    case 'vegetable-grower':
      emblem = `<path d="M34 62h52l-6 22H40l-6-22Z" fill="#C48F4A"/>
        <circle cx="48" cy="54" r="12" fill="#D94534"/>
        <ellipse cx="68" cy="52" rx="10" ry="14" transform="rotate(-14 68 52)" fill="#7E4282"/>
        <path d="M54 44 C56 32 68 30 74 38 C64 42 58 44 54 44 Z" fill="#6BB55A"/>`;
      break;
    case 'village-artisan':
      emblem = `<ellipse cx="60" cy="68" rx="24" ry="18" fill="#C8683C"/>
        <rect x="46" y="42" width="28" height="10" rx="4" fill="#9E4826"/>
        <ellipse cx="60" cy="42" rx="14" ry="4" fill="#E89A64"/>
        <path d="M40 68h40" stroke="#F7DFAC" stroke-width="2.4" stroke-dasharray="3 4"/>`;
      break;
    case 'village-farm':
      emblem = `<circle cx="60" cy="58" r="24" fill="none" stroke="${accent}" stroke-width="2.5"/>
        <path d="M40 64 Q60 40 80 64 Q60 88 40 64 Z" fill="#2A1D38" stroke="${accent}" stroke-width="2"/>
        <circle cx="60" cy="52" r="5" fill="#F4D378"/>
        <path d="M42 74 Q60 68 78 74" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>`;
      break;
    case 'village-kitchen':
      emblem = `<circle cx="60" cy="58" r="24" fill="none" stroke="${accent}" stroke-width="4.5"/>
        <circle cx="60" cy="58" r="15" fill="none" stroke="#E09432" stroke-width="4"/>
        <circle cx="60" cy="58" r="6" fill="#F4C44E"/>
        <path d="M32 82 Q60 92 88 82" stroke="#649C56" stroke-width="4" stroke-linecap="round"/>`;
      break;
    case 'nursery-farm':
      emblem = `<path d="M40 68h40l-5 20H45l-5-20Z" fill="#B85C34"/>
        <ellipse cx="60" cy="68" rx="20" ry="5.5" fill="#7D3B1E"/>
        <path d="M60 66V40" stroke="#7AC16A" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M60 52 C44 50 38 38 44 30 C54 32 60 42 60 52 Z" fill="#8CD474"/>
        <path d="M60 46 C76 44 82 32 76 24 C66 26 60 36 60 46 Z" fill="#63B254"/>
        <circle cx="60" cy="30" r="4" fill="#FFF7D8"/>`;
      break;
    case 'handloom-weavers':
      emblem = `<rect x="34" y="38" width="52" height="44" rx="4" fill="#9E2D4C" stroke="${accent}" stroke-width="2.5"/>
        <line x1="34" y1="52" x2="86" y2="52" stroke="${accent}" stroke-width="3"/>
        <line x1="34" y1="68" x2="86" y2="68" stroke="#F6DE92" stroke-width="2.2" stroke-dasharray="4 3"/>
        <path d="M24 60 Q60 44 96 60 Q60 76 24 60 Z" fill="#C98A3A" opacity="0.9"/>
        <ellipse cx="60" cy="60" rx="8" ry="4" fill="#FFF2C2"/>`;
      break;
    case 'toy-artisans':
      emblem = `<circle cx="60" cy="40" r="10" fill="#F2B862"/>
        <path d="M44 78 C44 58 76 58 76 78 Z" fill="#D94F38"/>
        <ellipse cx="60" cy="78" rx="18" ry="6" fill="#E8B944"/>
        <circle cx="56" cy="39" r="1.6" fill="#2A1610"/><circle cx="64" cy="39" r="1.6" fill="#2A1610"/>
        <path d="M46 52 H74" stroke="#F4D378" stroke-width="3" stroke-linecap="round"/>`;
      break;
    case 'clay-potters':
      emblem = `<ellipse cx="60" cy="66" rx="22" ry="18" fill="#B8522B"/>
        <ellipse cx="60" cy="66" rx="18" ry="14" fill="#D16838" opacity="0.45"/>
        <rect x="46" y="38" width="28" height="10" rx="4" fill="#8C3B1C"/>
        <ellipse cx="60" cy="38" rx="14" ry="4" fill="#E89A64"/>
        <path d="M40 66 Q60 72 80 66" stroke="#F8E2AC" stroke-width="2.4" stroke-dasharray="3 3" fill="none"/>`;
      break;
    case 'wood-craftsmen':
      emblem = `<rect x="40" y="34" width="40" height="28" rx="4" fill="#9E6230" stroke="${accent}" stroke-width="2.2"/>
        <rect x="34" y="60" width="52" height="9" rx="3" fill="#C4823E"/>
        <rect x="40" y="69" width="7" height="19" rx="2" fill="#8C5226"/>
        <rect x="73" y="69" width="7" height="19" rx="2" fill="#8C5226"/>
        <line x1="48" y1="42" x2="72" y2="42" stroke="#F8E2AC" stroke-width="2" stroke-linecap="round"/>
        <line x1="48" y1="50" x2="72" y2="50" stroke="#F8E2AC" stroke-width="2" stroke-linecap="round"/>`;
      break;
    case 'tewarys':
      emblem = `<ellipse cx="60" cy="70" rx="24" ry="16" fill="#C86A42"/>
        <ellipse cx="60" cy="56" rx="20" ry="8" fill="#F5D35E"/>
        <circle cx="52" cy="46" r="10" fill="#EA8AA4"/>
        <circle cx="68" cy="46" r="10" fill="#F6C84C"/>
        <circle cx="60" cy="36" r="4" fill="#FFF7D8"/>`;
      break;
    default:
      emblem = `<text x="60" y="68" text-anchor="middle" fill="${accent}" font-family="Georgia,serif" font-weight="700" font-size="30">${mono}</text>`;
  }

  return `
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <radialGradient id="${uid}-bg" cx="50%" cy="32%" r="72%">
          <stop offset="0%" stop-color="${bgWarm}"/>
          <stop offset="100%" stop-color="${bgDark}"/>
        </radialGradient>
        <linearGradient id="${uid}-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFF0B8"/>
          <stop offset="42%" stop-color="${accent}"/>
          <stop offset="100%" stop-color="#7D5114"/>
        </linearGradient>
        <radialGradient id="${uid}-glow" cx="50%" cy="42%" r="48%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.42"/>
          <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="120" height="120" fill="url(#${uid}-bg)"/>
      <circle cx="60" cy="52" r="48" fill="url(#${uid}-glow)"/>
      <!-- Double gold heritage crest ring -->
      <circle cx="60" cy="60" r="55" stroke="url(#${uid}-gold)" stroke-width="4.5"/>
      <circle cx="60" cy="60" r="49" stroke="${accent}" stroke-width="1" stroke-dasharray="2.5 3.5" opacity="0.7"/>
      <!-- Centerpiece vendor emblem -->
      ${emblem}
      <!-- Subtle top glint -->
      <path d="M26 30 Q60 6 94 30" stroke="#FFF6D6" stroke-width="1.5" opacity="0.35" stroke-linecap="round"/>
    </svg>
  `;
}

// Small circular category icons for the home strip (rich golden-tone icons)
export function getCategoryIconSVG(categoryId) {
  switch (categoryId) {
    case 'all':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M20 7 C21.2 15.6 24.4 18.8 33 20 C24.4 21.2 21.2 24.4 20 33 C18.8 24.4 15.6 21.2 7 20 C15.6 18.8 18.8 15.6 20 7 Z" fill="#2D5139"/></svg>`;
    case 'dairy-eggs':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M10 24h16c0 5-3.5 8-8 8s-8-3-8-8Z" fill="#8C4224"/><ellipse cx="14.5" cy="21" rx="3.4" ry="4.4" fill="#ECA86C"/><ellipse cx="20.5" cy="20.5" rx="3.4" ry="4.6" fill="#E39758"/><rect x="26" y="13" width="6.5" height="17" rx="1.6" fill="#C9A23D"/><ellipse cx="29.2" cy="13.5" rx="3.2" ry="1.3" fill="#FFFEFA"/></svg>`;
    case 'dry-fruits':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M8 22h24c-1 6-5 10-12 10s-11-4-12-10Z" fill="#C99A32"/><ellipse cx="15" cy="19" rx="4.5" ry="2.8" transform="rotate(-20 15 19)" fill="#EFE0BA"/><ellipse cx="24" cy="18.5" rx="4.2" ry="2.7" transform="rotate(22 24 18.5)" fill="#A86132"/><ellipse cx="19.5" cy="14" rx="3.5" ry="2.6" fill="#6E3B25"/></svg>`;
    case 'fruits':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M9 22h22l-2 9H11l-2-9Z" fill="#9E6E3B"/><circle cx="15" cy="19" r="5" fill="#7EA646"/><circle cx="24" cy="17.5" r="5.5" fill="#E88626"/><circle cx="19.5" cy="14.5" r="3.2" fill="#ECC835"/></svg>`;
    case 'grains':
    case 'rice-grains':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M20 32 L20 11" stroke="#6B5A32" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="15" cy="14" rx="4.2" ry="2.2" transform="rotate(35 15 14)" fill="#D29C32"/><ellipse cx="25" cy="14" rx="4.2" ry="2.2" transform="rotate(-35 25 14)" fill="#D29C32"/><ellipse cx="14.5" cy="20" rx="4.5" ry="2.3" transform="rotate(32 14.5 20)" fill="#C68C24"/><ellipse cx="25.5" cy="20" rx="4.5" ry="2.3" transform="rotate(-32 25.5 20)" fill="#C68C24"/><ellipse cx="20" cy="9" rx="2.3" ry="3.8" fill="#E6B84C"/></svg>`;
    case 'groceries':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M10 17c0-2 2-3 4-3h12c2 0 4 1 4 3v12a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V17Z" fill="#B88E52"/><rect x="13" y="10" width="14" height="4" rx="2" fill="#8C6634"/><circle cx="17" cy="23" r="4" fill="#E8B033"/><circle cx="24" cy="23" r="3.5" fill="#9B4D2B"/></svg>`;
    case 'handmade':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><ellipse cx="20" cy="27" rx="10" ry="5" fill="#8C4224"/><path d="M10 27c0-6 4-10 10-10s10 4 10 10" fill="#B86239"/><rect x="15" y="12" width="10" height="5" rx="2" fill="#7D3B1E"/><line x1="12" y1="25" x2="28" y2="25" stroke="#F7DFAC" stroke-width="1.6" stroke-dasharray="2 3"/></svg>`;
    case 'home-made':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><rect x="12" y="13" width="16" height="18" rx="4" fill="#B84B2F"/><rect x="14" y="9" width="12" height="4.5" rx="1.5" fill="#2D5139"/><rect x="12" y="19" width="16" height="6.5" fill="#FBF6EC"/><path d="M16 22.3h8" stroke="#8C6239" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    case 'ice-cream':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="20" cy="15" r="7" fill="#EFA82F"/><circle cx="15" cy="18" r="5" fill="#EA849C"/><path d="M11 21h18c-1 7-4 11-9 11s-8-4-9-11Z" fill="#9B4D2B"/><rect x="18" y="8" width="4" height="2" rx="1" fill="#4D7E4E"/></svg>`;
    case 'oils-spices':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><rect x="14" y="8" width="5" height="3.5" rx="1" fill="#7D6B33"/><path d="M13 12h7l1 4v14a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V16l1-4Z" fill="#D4B22A"/><path d="M21 24h11c-.6 5-2.6 8-5.5 8s-4.9-3-5.5-8Z" fill="#8C4F30"/><path d="M22 24c0-5 9-5 9 0" fill="#E8AE1E"/></svg>`;
    case 'pantry':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><rect x="13" y="9" width="14" height="4.5" rx="2" fill="#8B4D2B"/><rect x="11" y="13.5" width="18" height="18" rx="4" fill="#C9742D"/><rect x="11" y="19" width="18" height="7" fill="#FBF6EC"/><line x1="14.5" y1="22.5" x2="25.5" y2="22.5" stroke="#B6A88A" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    case 'snacks':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><ellipse cx="20" cy="27" rx="13" ry="5" fill="#4E7E42"/><circle cx="15" cy="22" r="5.5" fill="none" stroke="#CC7B24" stroke-width="2.6"/><circle cx="15" cy="22" r="2.2" fill="#CC7B24"/><circle cx="25" cy="21" r="4" fill="#EBB63B"/><circle cx="23" cy="26" r="2.8" fill="#B5753C"/></svg>`;
    case 'wood-furniture':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><rect x="12" y="8" width="16" height="12" rx="2" fill="#8C5428"/><rect x="9" y="20" width="22" height="4.5" rx="1.5" fill="#B8763C"/><rect x="11" y="24.5" width="3.5" height="9" rx="1" fill="#7D4A22"/><rect x="25.5" y="24.5" width="3.5" height="9" rx="1" fill="#7D4A22"/><line x1="15" y1="12" x2="25" y2="12" stroke="#EBC988" stroke-width="1.4"/></svg>`;
    case 'clay-pot':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><ellipse cx="20" cy="24" rx="10" ry="8" fill="#A64E2A"/><rect x="13" y="11" width="14" height="6" rx="2.5" fill="#7D381C"/><ellipse cx="20" cy="11" rx="7" ry="2.2" fill="#D47448"/><path d="M12 24 Q20 27 28 24" stroke="#F7DFAC" stroke-width="1.6" stroke-dasharray="2 2.5" fill="none"/></svg>`;
    case 'handloom':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><rect x="8" y="10" width="24" height="20" rx="3" fill="#9E2D4C"/><rect x="8" y="17" width="24" height="5" fill="#E8B94C"/><path d="M12 10v20M20 10v20M28 10v20" stroke="#F6DE92" stroke-width="1.4" opacity="0.65"/></svg>`;
    case 'handmade-toys':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="20" cy="12" r="5" fill="#EFA86C"/><path d="M11 30 C11 19 29 19 29 30 Z" fill="#D44632"/><ellipse cx="20" cy="30" rx="10" ry="3.5" fill="#E8B944"/><path d="M14 21 H26" stroke="#F7E29C" stroke-width="2" stroke-linecap="round"/></svg>`;
    case 'nursery-farm':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M12 24h16l-2 8H14l-2-8Z" fill="#9B5233"/><path d="M20 23V12" stroke="#4D8641" stroke-width="2.4" stroke-linecap="round"/><path d="M20 18 C13 17 10 11 13 8 C17 9 20 14 20 18 Z" fill="#6EB257"/><path d="M20 15 C27 14 30 8 27 5 C23 6 20 11 20 15 Z" fill="#529142"/></svg>`;
    case 'vegetables':
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M9 22h22l-2 9H11l-2-9Z" fill="#9E6E3B"/><circle cx="15" cy="19" r="4.8" fill="#D44130"/><ellipse cx="24" cy="18.5" rx="4" ry="5.5" fill="#703E78"/><path d="M19 14c1-3 3-4 5-2" stroke="#4D7E4E" stroke-width="2.2" stroke-linecap="round"/></svg>`;
    default:
      return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="20" cy="20" r="10" fill="#2D5139"/></svg>`;
  }
}

// Shared cinematic backdrop stage helper
function cinematicStage(prefix, topColor, midColor, glowColor, tableTop, tableDark, content) {
  const uid = nextUid(prefix);
  return `
    <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <radialGradient id="${uid}-bg" cx="50%" cy="32%" r="74%">
          <stop offset="0%" stop-color="${glowColor}"/>
          <stop offset="46%" stop-color="${midColor}"/>
          <stop offset="100%" stop-color="${topColor}"/>
        </radialGradient>
        <linearGradient id="${uid}-tbl" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${tableTop}"/>
          <stop offset="100%" stop-color="${tableDark}"/>
        </linearGradient>
        <radialGradient id="${uid}-vig" cx="50%" cy="48%" r="65%">
          <stop offset="52%" stop-color="#000" stop-opacity="0"/>
          <stop offset="100%" stop-color="#090D0A" stop-opacity="0.52"/>
        </radialGradient>
      </defs>
      <rect width="200" height="200" fill="url(#${uid}-bg)"/>
      <!-- Atmospheric golden-hour bokeh orbs -->
      <circle cx="38" cy="48" r="22" fill="${glowColor}" opacity="0.22"/>
      <circle cx="164" cy="42" r="28" fill="${glowColor}" opacity="0.18"/>
      <circle cx="148" cy="96" r="14" fill="#FFF0C4" opacity="0.12"/>
      <circle cx="52" cy="92" r="10" fill="#FFF0C4" opacity="0.12"/>
      <!-- Dramatic warm sunbeam -->
      <polygon points="100,-10 10,145 190,145" fill="#FFE7A6" opacity="0.09"/>
      <!-- Weathered wooden table horizon -->
      <rect x="0" y="138" width="200" height="62" fill="url(#${uid}-tbl)"/>
      <line x1="0" y1="138" x2="200" y2="138" stroke="${glowColor}" stroke-width="1" opacity="0.4"/>
      <line x1="0" y1="164" x2="200" y2="164" stroke="#000" stroke-width="1" opacity="0.18"/>
      <!-- Centerpiece subject -->
      ${content}
      <!-- Subtle cinematic edge vignette & drifting dust motes -->
      <circle cx="62" cy="64" r="1.4" fill="#FFF4C8" opacity="0.6"/>
      <circle cx="138" cy="52" r="1.8" fill="#FFF4C8" opacity="0.5"/>
      <circle cx="122" cy="84" r="1.2" fill="#FFF4C8" opacity="0.55"/>
      <rect width="200" height="200" fill="url(#${uid}-vig)"/>
    </svg>
  `;
}

// Cinematic Category Cards (13 categories)
export function getCategoryCardSVG(categoryId) {
  switch (categoryId) {
    case 'dairy-eggs':
      return cinematicStage('cd-de', '#182A22', '#3F5A45', '#F3BE68', '#7A4F2B', '#3E2411', `
        <ellipse cx="100" cy="156" rx="74" ry="11" fill="#1C0E05" opacity="0.55"/>
        <path d="M116 64 H156 L149 144 H123 Z" fill="#D4A63B"/>
        <path d="M122 64 L126 140" stroke="#FFF2B8" stroke-width="4" opacity="0.45"/>
        <ellipse cx="136" cy="64" rx="20" ry="6" fill="#FFFEFA"/>
        <ellipse cx="76" cy="136" rx="48" ry="20" fill="#8C4223"/>
        <ellipse cx="76" cy="118" rx="45" ry="13" fill="#B86239"/>
        <ellipse cx="56" cy="112" rx="12" ry="16" transform="rotate(-14 56 112)" fill="#F0A56B"/>
        <ellipse cx="78" cy="108" rx="12.5" ry="16" fill="#E39054"/>
        <ellipse cx="100" cy="112" rx="12" ry="16" transform="rotate(14 100 112)" fill="#F7BE8B"/>
        <ellipse cx="68" cy="122" rx="11" ry="13" fill="#D98349"/>
      `);
    case 'dry-fruits':
      return cinematicStage('cd-df', '#22150D', '#5E381D', '#F7C25B', '#6E4322', '#361D0B', `
        <ellipse cx="100" cy="156" rx="78" ry="12" fill="#170B03" opacity="0.6"/>
        <path d="M64 78 H136 C133 106 118 116 100 116 C82 116 67 106 64 78 Z" fill="#B58222"/>
        <ellipse cx="100" cy="78" rx="36" ry="9" fill="#E8BF52"/>
        <circle cx="84" cy="74" r="6.5" fill="#F0B036"/><circle cx="100" cy="71" r="7" fill="#5D2F1D"/><circle cx="116" cy="74" r="6.5" fill="#703A24"/>
        <path d="M22 116 H96 C93 144 78 154 59 154 C40 154 25 144 22 116 Z" fill="#D29E33"/>
        <ellipse cx="59" cy="116" rx="37" ry="9" fill="#F3CE68"/>
        <circle cx="46" cy="112" r="7" fill="#FFF0C8"/><circle cx="60" cy="109" r="7.5" fill="#F7E4B4"/><circle cx="74" cy="112" r="7" fill="#FFF0C8"/>
        <path d="M104 118 H178 C175 146 160 156 141 156 C122 156 107 146 104 118 Z" fill="#C4902A"/>
        <ellipse cx="141" cy="118" rx="37" ry="9" fill="#E8BF52"/>
        <ellipse cx="128" cy="112" rx="9" ry="5.5" transform="rotate(-18 128 112)" fill="#A45428"/>
        <ellipse cx="146" cy="110" rx="9.5" ry="5.5" transform="rotate(14 146 110)" fill="#B86432"/>
        <ellipse cx="159" cy="116" rx="8" ry="5" fill="#8C431E"/>
      `);
    case 'fruits':
      return cinematicStage('cd-fr', '#162D24', '#406B47', '#FAD064', '#6E4A29', '#36210E', `
        <ellipse cx="100" cy="160" rx="76" ry="11" fill="#170C03" opacity="0.55"/>
        <path d="M40 100 C28 66 46 48 64 62 C58 78 58 96 64 106 Z" fill="#F2CC38"/>
        <path d="M50 96 C40 66 58 48 76 62 C70 78 70 96 76 106 Z" fill="#FFE062"/>
        <ellipse cx="106" cy="88" rx="25" ry="20" transform="rotate(-24 106 88)" fill="#EC8624"/>
        <ellipse cx="94" cy="84" rx="16" ry="13" fill="#D94D24" opacity="0.55"/>
        <ellipse cx="144" cy="100" rx="24" ry="20" transform="rotate(18 144 100)" fill="#4D804A"/>
        <ellipse cx="144" cy="100" rx="16" ry="13" transform="rotate(18 144 100)" fill="#EC7844"/>
        <path d="M24 106 H176 L160 158 H40 Z" fill="#A6743E"/>
        <path d="M28 122 H172 M34 140 H166" stroke="#754D22" stroke-width="3.5"/>
        <circle cx="70" cy="104" r="15" fill="#8FB34D"/>
        <circle cx="110" cy="106" r="16" fill="#7CA044"/>
        <circle cx="90" cy="108" r="14" fill="#EA8C8C"/>
      `);
    case 'grains':
    case 'rice-grains':
      return cinematicStage('cd-gr', '#1C1410', '#5E3826', '#F4C15E', '#6D4826', '#331E0C', `
        <ellipse cx="100" cy="160" rx="72" ry="11" fill="#170B04" opacity="0.6"/>
        <circle cx="100" cy="96" r="64" fill="#8C5D2D"/>
        <circle cx="100" cy="96" r="56" fill="#BC8746"/>
        <path d="M100 40 A56 56 0 0 0 100 152 Z" fill="#8F3420"/>
        <path d="M100 40 A56 56 0 0 1 100 152 Z" fill="#DFB864"/>
        <line x1="100" y1="40" x2="100" y2="152" stroke="#FFF0CA" stroke-width="2"/>
        <g fill="#D1785B"><circle cx="68" cy="74" r="3.2"/><circle cx="80" cy="94" r="3.2"/><circle cx="62" cy="110" r="3.2"/><circle cx="84" cy="126" r="3.2"/></g>
        <g fill="#B48734"><circle cx="118" cy="72" r="3.2"/><circle cx="136" cy="90" r="3.2"/><circle cx="122" cy="114" r="3.2"/><circle cx="138" cy="126" r="3.2"/></g>
      `);
    case 'groceries':
    case 'pantry':
      return cinematicStage('cd-gp', '#1C150E', '#4F341D', '#EAB553', '#6A4424', '#2F1B0B', `
        <rect x="20" y="24" width="26" height="40" rx="4" fill="#D49234" opacity="0.88"/>
        <rect x="56" y="20" width="28" height="44" rx="4" fill="#9E4A2C" opacity="0.88"/>
        <rect x="96" y="26" width="26" height="38" rx="4" fill="#E0B046" opacity="0.88"/>
        <rect x="134" y="20" width="32" height="44" rx="4" fill="#467048" opacity="0.88"/>
        <rect x="0" y="64" width="200" height="7" fill="#3B2312"/>
        <path d="M18 102 Q52 86 84 102 L78 164 H24 Z" fill="#C89B5C"/>
        <ellipse cx="51" cy="102" rx="30" ry="11" fill="#F0B536"/>
        <path d="M68 112 Q100 96 132 112 L126 164 H74 Z" fill="#B58648"/>
        <ellipse cx="100" cy="112" rx="30" ry="11" fill="#DC682E"/>
        <path d="M120 104 Q152 88 182 104 L176 164 H124 Z" fill="#D4B074"/>
        <ellipse cx="151" cy="104" rx="28" ry="10" fill="#FFFDF5"/>
      `);
    case 'handmade':
      return cinematicStage('cd-hm', '#221712', '#5B3726', '#F0B660', '#754C2C', '#38210F', `
        <ellipse cx="100" cy="158" rx="76" ry="11" fill="#170B04" opacity="0.6"/>
        <path d="M26 102 H92 L82 156 H36 Z" fill="#C89B5C"/>
        <path d="M30 118 H88 M34 136 H84" stroke="#8C6232" stroke-width="3.2"/>
        <path d="M40 102 C40 76 78 76 78 102" stroke="#9B6E36" stroke-width="4.5" fill="none"/>
        <ellipse cx="132" cy="128" rx="38" ry="29" fill="#A64C29"/>
        <rect x="110" y="88" width="44" height="14" rx="5" fill="#C8683C"/>
        <ellipse cx="132" cy="88" rx="22" ry="6" fill="#E89A64"/>
        <circle cx="114" cy="128" r="3.2" fill="#FFF2D6"/><circle cx="132" cy="132" r="3.2" fill="#FFF2D6"/><circle cx="150" cy="128" r="3.2" fill="#FFF2D6"/>
        <path d="M138 26 V50" stroke="#E6B464" stroke-width="2"/>
        <path d="M126 50 H150 L155 68 H121 Z" fill="#C8683C"/>
      `);
    case 'home-made':
      return cinematicStage('cd-hd', '#281611', '#693420', '#F5B856', '#724928', '#38200D', `
        <ellipse cx="100" cy="158" rx="78" ry="12" fill="#160A03" opacity="0.6"/>
        <path d="M16 150 C50 136 150 136 184 150 C152 166 48 166 16 150 Z" fill="#5A8C4E"/>
        <rect x="36" y="70" width="56" height="82" rx="14" fill="#BA4426"/>
        <rect x="44" y="56" width="40" height="16" rx="4.5" fill="#234A32"/>
        <rect x="44" y="96" width="40" height="30" rx="4.5" fill="#FFF6E2"/>
        <rect x="46" y="80" width="8" height="58" rx="4" fill="#FFA87D" opacity="0.45"/>
        <rect x="108" y="80" width="54" height="72" rx="13" fill="#D48B22"/>
        <rect x="115" y="66" width="40" height="15" rx="4.5" fill="#6E3E1F"/>
        <rect x="116" y="102" width="38" height="26" rx="4.5" fill="#FFF6E2"/>
        <rect x="118" y="88" width="7" height="50" rx="3.5" fill="#FFE8A6" opacity="0.5"/>
      `);
    case 'ice-cream':
      return cinematicStage('cd-ic', '#281420', '#6B2C46', '#FAD07E', '#6B4229', '#321D10', `
        <ellipse cx="100" cy="160" rx="76" ry="11" fill="#14070D" opacity="0.6"/>
        <path d="M40 50 H78 L71 138 H47 Z" fill="#FFFDF5" opacity="0.92"/>
        <rect x="45" y="68" width="28" height="58" fill="#F6DE8D"/>
        <circle cx="59" cy="50" r="15" fill="#FFECC0"/>
        <ellipse cx="114" cy="138" rx="36" ry="23" fill="#A64E29"/>
        <ellipse cx="114" cy="118" rx="30" ry="10.5" fill="#F4CC44"/>
        <circle cx="102" cy="116" r="2.5" fill="#5D8C48"/><circle cx="122" cy="119" r="2.5" fill="#5D8C48"/>
        <circle cx="144" cy="84" r="22" fill="#EC86A0"/>
        <circle cx="110" cy="64" r="21" fill="#F6AE32"/>
      `);
    case 'oils-spices':
      return cinematicStage('cd-os', '#26180E', '#693E18', '#F9C446', '#724621', '#351D0A', `
        <ellipse cx="100" cy="158" rx="78" ry="11" fill="#140A02" opacity="0.6"/>
        <rect x="86" y="34" width="28" height="14" rx="3.5" fill="#9E7038"/>
        <path d="M84 48 H116 L120 70 V142 A11 11 0 0 1 109 153 H91 A11 11 0 0 1 80 142 V70 Z" fill="#F4DF9B"/>
        <rect x="88" y="68" width="9" height="72" rx="4.5" fill="#FFFDF5" opacity="0.65"/>
        <rect x="84" y="92" width="32" height="28" rx="4" fill="#FFF6E2"/>
        <path d="M22 124 H74 C72 146 60 156 48 156 C36 156 24 146 22 124 Z" fill="#7C4322"/>
        <path d="M26 124 C29 98 67 98 70 124 Z" fill="#F2B41A"/>
        <path d="M126 124 H178 C176 146 164 156 152 156 C140 156 128 146 126 124 Z" fill="#7C4322"/>
        <path d="M130 124 C133 98 171 98 174 124 Z" fill="#C43822"/>
      `);
    case 'snacks':
      return cinematicStage('cd-sn', '#1E1A0E', '#57421D', '#F8C450', '#704B26', '#331F0B', `
        <ellipse cx="100" cy="128" rx="82" ry="44" fill="#46783C"/>
        <ellipse cx="100" cy="124" rx="76" ry="38" fill="#5E944E"/>
        <circle cx="64" cy="118" r="26" fill="none" stroke="#CC7824" stroke-width="5.5"/>
        <circle cx="64" cy="118" r="15" fill="none" stroke="#B5641A" stroke-width="5"/>
        <circle cx="64" cy="118" r="5.5" fill="#D98B30"/>
        <circle cx="134" cy="126" r="12" fill="#F7CE48"/><circle cx="150" cy="116" r="11" fill="#EBB835"/><circle cx="126" cy="114" r="10.5" fill="#F0C23C"/>
        <circle cx="106" cy="138" r="11" fill="#C9883C"/><circle cx="126" cy="142" r="11" fill="#B6742C"/><circle cx="116" cy="126" r="11" fill="#DC9A4E"/>
      `);
    case 'wood-furniture':
      return cinematicStage('cd-wf', '#1F140C', '#5E3B1E', '#F4C66E', '#6B4424', '#2F1A0A', `
        <ellipse cx="100" cy="158" rx="78" ry="11" fill="#130902" opacity="0.62"/>
        <!-- Handcrafted teak Chettinad chair (left-center) -->
        <rect x="44" y="48" width="54" height="58" rx="6" fill="#8C5226"/>
        <rect x="52" y="58" width="38" height="38" rx="3" fill="#B5743A"/>
        <line x1="60" y1="58" x2="60" y2="96" stroke="#6E3B18" stroke-width="3"/>
        <line x1="71" y1="58" x2="71" y2="96" stroke="#6E3B18" stroke-width="3"/>
        <line x1="82" y1="58" x2="82" y2="96" stroke="#6E3B18" stroke-width="3"/>
        <rect x="36" y="102" width="70" height="12" rx="4" fill="#C98842"/>
        <rect x="42" y="114" width="9" height="44" rx="2.5" fill="#7D4620"/>
        <rect x="91" y="114" width="9" height="44" rx="2.5" fill="#7D4620"/>
        <rect x="51" y="138" width="40" height="5" rx="2" fill="#633616"/>
        <!-- Low carved pooja stool / manai (right) -->
        <rect x="118" y="128" width="54" height="11" rx="3" fill="#C4803C"/>
        <rect x="124" y="139" width="8" height="19" rx="2" fill="#7A441E"/>
        <rect x="158" y="139" width="8" height="19" rx="2" fill="#7A441E"/>
        <line x1="126" y1="133" x2="164" y2="133" stroke="#F4CE7A" stroke-width="1.8" opacity="0.65"/>
        <!-- Subtle wood grain shimmer -->
        <path d="M56 108 H94" stroke="#FFE09C" stroke-width="2" opacity="0.5" stroke-linecap="round"/>
      `);
    case 'clay-pot':
      return cinematicStage('cd-cp', '#26140D', '#753920', '#F7B95C', '#6E4424', '#311A0B', `
        <ellipse cx="100" cy="158" rx="78" ry="11" fill="#140803" opacity="0.62"/>
        <ellipse cx="82" cy="122" rx="38" ry="34" fill="#A64824"/>
        <path d="M58 104 C54 122 58 140 72 150" stroke="#DE8454" stroke-width="4" stroke-linecap="round" opacity="0.45"/>
        <rect x="60" y="76" width="44" height="14" rx="5" fill="#7D3418"/>
        <ellipse cx="82" cy="76" rx="22" ry="6" fill="#D47448"/>
        <path d="M46 120 Q82 128 118 120" stroke="#F7DFAC" stroke-width="2.5" stroke-dasharray="3.5 4" fill="none"/>
        <path d="M108 124 H176 C172 148 158 158 142 158 C126 158 112 148 108 124 Z" fill="#8C3B1C"/>
        <ellipse cx="142" cy="124" rx="34" ry="9" fill="#C45C32"/>
        <ellipse cx="142" cy="123" rx="28" ry="6" fill="#4A1F10"/>
        <ellipse cx="146" cy="112" rx="20" ry="5" fill="#B8562E"/>
        <circle cx="146" cy="106" r="5" fill="#8C3B1C"/>
      `);
    case 'handloom':
      return cinematicStage('cd-hl', '#26121D', '#6E223E', '#F8C964', '#6E4624', '#311A0B', `
        <ellipse cx="100" cy="158" rx="78" ry="11" fill="#14070B" opacity="0.62"/>
        <rect x="30" y="114" width="140" height="36" rx="8" fill="#285842"/>
        <rect x="30" y="128" width="140" height="9" fill="#EAB948"/>
        <rect x="36" y="84" width="128" height="34" rx="8" fill="#9E2948"/>
        <rect x="36" y="96" width="128" height="9" fill="#F4CC62"/>
        <rect x="44" y="58" width="112" height="30" rx="7" fill="#D98B28"/>
        <rect x="44" y="68" width="112" height="7" fill="#FFF0B8" opacity="0.8"/>
        <path d="M46 148 Q100 132 154 148 Q100 164 46 148 Z" fill="#9C6030"/>
        <ellipse cx="100" cy="148" rx="18" ry="6" fill="#3D2212"/>
        <ellipse cx="100" cy="148" rx="12" ry="3.5" fill="#F4CE68"/>
      `);
    case 'handmade-toys':
      return cinematicStage('cd-ht', '#26160E', '#6B3B20', '#FAD06A', '#6E4624', '#321C0A', `
        <ellipse cx="100" cy="158" rx="78" ry="11" fill="#140903" opacity="0.62"/>
        <ellipse cx="100" cy="146" rx="28" ry="9" fill="#EAB948"/>
        <path d="M74 146 C74 102 126 102 126 146 Z" fill="#C9382B"/>
        <path d="M84 114 H116" stroke="#F8DC88" stroke-width="4" stroke-linecap="round"/>
        <circle cx="100" cy="76" r="18" fill="#F0AA6E"/>
        <path d="M86 68 Q100 50 114 68 Z" fill="#2A1B16"/>
        <circle cx="100" cy="68" r="2.5" fill="#C9382B"/>
        <circle cx="94" cy="76" r="2" fill="#2A1610"/><circle cx="106" cy="76" r="2" fill="#2A1610"/>
        <path d="M94 84 Q100 88 106 84" stroke="#8C3A22" stroke-width="2" stroke-linecap="round" fill="none"/>
        <rect x="24" y="122" width="44" height="20" rx="5" fill="#D48B28"/>
        <circle cx="34" cy="146" r="10" fill="#4E2A16"/><circle cx="58" cy="146" r="10" fill="#4E2A16"/>
        <circle cx="34" cy="146" r="4" fill="#F4CE68"/><circle cx="58" cy="146" r="4" fill="#F4CE68"/>
        <path d="M138 112 H174 C172 132 162 146 156 152 C150 146 140 132 138 112 Z" fill="#2D7856"/>
        <path d="M140 124 H172" stroke="#F4CE68" stroke-width="4"/>
        <line x1="156" y1="152" x2="156" y2="158" stroke="#E8C988" stroke-width="3" stroke-linecap="round"/>
      `);
    case 'nursery-farm':
      return cinematicStage('cd-nf', '#11291B', '#2C613B', '#EEDB72', '#6C4926', '#321E0B', `
        <ellipse cx="100" cy="160" rx="76" ry="11" fill="#110902" opacity="0.58"/>
        <path d="M30 124h36l-4 28H34l-4-28Z" fill="#9C4D2A"/>
        <ellipse cx="48" cy="124" rx="18" ry="5" fill="#5E2D18"/>
        <path d="M48 122V92" stroke="#5EA64C" stroke-width="3" stroke-linecap="round"/>
        <path d="M48 106 C34 104 28 94 34 86 C42 88 48 96 48 106 Z" fill="#7AC862"/>
        <path d="M48 98 C62 96 66 86 60 78 C52 80 48 88 48 98 Z" fill="#589B46"/>
        <path d="M74 114h52l-6 40H80l-6-40Z" fill="#B85C34"/>
        <ellipse cx="100" cy="114" rx="26" ry="7" fill="#6E331A"/>
        <path d="M100 112V58" stroke="#64A850" stroke-width="4" stroke-linecap="round"/>
        <path d="M100 78 C74 74 66 56 76 46 C90 50 98 64 100 78 Z" fill="#8CD474"/>
        <path d="M100 68 C126 64 134 46 124 36 C110 40 102 54 100 68 Z" fill="#63B254"/>
        <path d="M100 58 C92 42 100 30 108 32 C108 42 104 52 100 58 Z" fill="#A6E088"/>
        <path d="M136 128h34l-4 24h-26l-4-24Z" fill="#8C4224"/>
        <ellipse cx="153" cy="128" rx="17" ry="4.5" fill="#542815"/>
        <path d="M153 126V98" stroke="#4D8C40" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="145" cy="96" r="5.5" fill="#FFFDF5"/><circle cx="160" cy="92" r="5.5" fill="#FFFDF5"/><circle cx="152" cy="86" r="5" fill="#FFFDF5"/>
        <circle cx="145" cy="96" r="2" fill="#F4C246"/><circle cx="160" cy="92" r="2" fill="#F4C246"/><circle cx="152" cy="86" r="1.8" fill="#F4C246"/>
      `);
    case 'vegetables':
      return cinematicStage('cd-vg', '#122619', '#2E5E36', '#EED36E', '#6D4927', '#331F0C', `
        <ellipse cx="100" cy="162" rx="76" ry="11" fill="#110902" opacity="0.58"/>
        <path d="M22 104 H178 L162 160 H38 Z" fill="#A6743E"/>
        <path d="M28 122 H172 M34 142 H166" stroke="#754D22" stroke-width="3.5"/>
        <circle cx="56" cy="88" r="20" fill="#D93F2E"/>
        <circle cx="50" cy="82" r="6" fill="#FF9888" opacity="0.45"/>
        <circle cx="84" cy="80" r="18" fill="#E65238"/>
        <ellipse cx="132" cy="80" rx="16" ry="23" transform="rotate(-18 132 80)" fill="#703E7A"/>
        <ellipse cx="152" cy="92" rx="15" ry="20" transform="rotate(14 152 92)" fill="#582E61"/>
        <rect x="46" y="98" width="58" height="11" rx="5.5" transform="rotate(-10 46 98)" fill="#4D8641"/>
        <rect x="56" y="110" width="60" height="10" rx="5" transform="rotate(6 56 110)" fill="#629D54"/>
      `);
    default:
      return getProductSVG('red-rice');
  }
}

// Cinematic Product Photography-Style SVG Illustrations
export function getProductSVG(productId) {
  switch (productId) {
    case 'red-rice':
      return cinematicStage('pr-rr', '#18241C', '#4A3122', '#F4BC5C', '#784F2A', '#341E0C', `
        <ellipse cx="100" cy="158" rx="60" ry="10" fill="#140A03" opacity="0.62"/>
        <!-- Flanking paddy grain silhouettes catching golden backlight -->
        <g stroke="#688E56" stroke-width="2.2" stroke-linecap="round">
          <path d="M36 164 C22 126 22 86 38 44"/>
          <path d="M164 164 C178 126 178 86 162 44"/>
        </g>
        <g fill="#EBB944">
          <ellipse cx="26" cy="78" rx="5" ry="2.4" transform="rotate(-30 26 78)"/>
          <ellipse cx="38" cy="68" rx="5" ry="2.4" transform="rotate(30 38 68)"/>
          <ellipse cx="174" cy="78" rx="5" ry="2.4" transform="rotate(30 174 78)"/>
          <ellipse cx="162" cy="68" rx="5" ry="2.4" transform="rotate(-30 162 68)"/>
        </g>
        <!-- Terracotta heirloom bowl -->
        <path d="M46 126 C48 152 68 162 100 162 C132 162 152 152 154 126 Z" fill="#8C4022"/>
        <ellipse cx="100" cy="126" rx="54" ry="16" fill="#B85C34"/>
        <ellipse cx="100" cy="125" rx="48" ry="12" fill="#5E2614"/>
        <!-- Mounded ruby red rice -->
        <path d="M52 126 C60 98 140 98 148 126 C132 138 68 138 52 126 Z" fill="#9E3B22"/>
        <g fill="#DC8362">
          <ellipse cx="76" cy="118" rx="3.5" ry="1.6" transform="rotate(-12 76 118)"/>
          <ellipse cx="90" cy="112" rx="3.5" ry="1.6" transform="rotate(14 90 112)"/>
          <ellipse cx="104" cy="115" rx="3.5" ry="1.6" transform="rotate(-8 104 115)"/>
          <ellipse cx="118" cy="111" rx="3.5" ry="1.6" transform="rotate(18 118 111)"/>
          <ellipse cx="130" cy="119" rx="3.5" ry="1.6" transform="rotate(-14 130 119)"/>
          <ellipse cx="96" cy="126" rx="3.4" ry="1.5"/>
          <ellipse cx="114" cy="124" rx="3.4" ry="1.5"/>
        </g>
      `);
    case 'wildflower-honey':
      return cinematicStage('pr-wh', '#1F180B', '#6B4914', '#FFD25A', '#734A22', '#331D0A', `
        <ellipse cx="100" cy="158" rx="52" ry="9" fill="#170C03" opacity="0.65"/>
        <!-- Glowing golden honey jar -->
        <rect x="64" y="62" width="72" height="92" rx="16" fill="#F2AA24"/>
        <rect x="70" y="70" width="60" height="78" rx="12" fill="#CF7E10"/>
        <rect x="74" y="72" width="11" height="68" rx="5.5" fill="#FFF0A8" opacity="0.72"/>
        <rect x="120" y="84" width="5" height="46" rx="2.5" fill="#FFE894" opacity="0.4"/>
        <rect x="76" y="96" width="48" height="32" rx="5" fill="#FFF6E2"/>
        <line x1="84" y1="108" x2="116" y2="108" stroke="#9C7B48" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="90" y1="117" x2="110" y2="117" stroke="#CBB78E" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="68" y="46" width="64" height="17" rx="5.5" fill="#7D4A24"/>
        <rect x="74" y="44" width="52" height="5" rx="2.5" fill="#A66838"/>
        <!-- Honey dipper -->
        <g transform="rotate(-36 146 132)">
          <rect x="143" y="102" width="6" height="58" rx="3" fill="#8C542C"/>
          <ellipse cx="146" cy="106" rx="10" ry="13" fill="#C8823A"/>
          <ellipse cx="146" cy="112" rx="9" ry="5" fill="#F4B028"/>
        </g>
        <!-- Wildflower accent -->
        <g transform="translate(36, 98)"><circle cx="0" cy="-6" r="4.5" fill="#FFFDF5"/><circle cx="6" cy="-2" r="4.5" fill="#FFFDF5"/><circle cx="4" cy="5" r="4.5" fill="#FFFDF5"/><circle cx="-4" cy="5" r="4.5" fill="#FFFDF5"/><circle cx="-6" cy="-2" r="4.5" fill="#FFFDF5"/><circle cx="0" cy="0" r="3.4" fill="#F4B224"/></g>
      `);
    case 'palm-jaggery':
      return cinematicStage('pr-pj', '#1E140E', '#54321D', '#EEA750', '#6E4624', '#331D0B', `
        <ellipse cx="100" cy="156" rx="64" ry="10" fill="#140902" opacity="0.62"/>
        <path d="M36 140 C52 124 148 124 164 140 C154 158 46 160 36 140 Z" fill="#528246"/>
        <path d="M40 140 Q100 143 160 140" stroke="#7EB06E" stroke-width="2"/>
        <path d="M52 138 C52 108 66 96 82 96 C98 96 112 108 112 138 Z" fill="#4D2A17"/>
        <path d="M96 138 C96 110 110 98 124 98 C138 98 152 110 152 138 Z" fill="#63351C"/>
        <path d="M68 144 C68 106 84 86 102 86 C120 86 136 106 136 144 Z" fill="#7C4323"/>
        <path d="M82 104 C88 94 96 90 106 90" stroke="#D48B4E" stroke-width="3.5" stroke-linecap="round" opacity="0.7"/>
      `);
    case 'turmeric-powder':
      return cinematicStage('pr-tp', '#24180A', '#754C0E', '#FFD046', '#724621', '#331C0A', `
        <ellipse cx="100" cy="158" rx="60" ry="10" fill="#160B02" opacity="0.62"/>
        <path d="M36 156 C16 118 18 78 38 42 C48 76 50 118 36 156 Z" fill="#4A7342"/>
        <path d="M164 156 C184 118 182 78 162 42 C152 76 150 118 164 156 Z" fill="#4A7342"/>
        <path d="M56 116 C60 76 84 62 100 60 C116 62 140 76 144 116 Z" fill="#F2B416"/>
        <path d="M72 114 C78 82 92 68 102 66 C106 78 96 102 82 116 Z" fill="#FFE062" opacity="0.75"/>
        <path d="M48 112 H152 C148 144 130 158 100 158 C70 158 52 144 48 112 Z" fill="#8C4223"/>
        <ellipse cx="100" cy="112" rx="52" ry="9" fill="#B85C34"/>
        <ellipse cx="100" cy="112" rx="46" ry="6" fill="#F2B416"/>
        <path d="M122 158 C134 148 150 148 162 156 C156 166 134 168 122 158 Z" fill="#CE8822"/>
      `);
    case 'coconut-oil':
      return cinematicStage('pr-co', '#16281F', '#3C5E44', '#F4DB8D', '#6E4624', '#331D0B', `
        <ellipse cx="100" cy="160" rx="58" ry="9" fill="#130902" opacity="0.6"/>
        <rect x="84" y="38" width="32" height="14" rx="3.5" fill="#A67442"/>
        <path d="M82 52 H118 L120 72 C134 80 138 92 138 108 V144 A14 14 0 0 1 124 158 H76 A14 14 0 0 1 62 144 V108 C62 92 66 80 80 72 Z" fill="#F7E8B6"/>
        <rect x="74" y="88" width="9" height="58" rx="4.5" fill="#FFFDF5" opacity="0.82"/>
        <rect x="76" y="102" width="48" height="32" rx="5" fill="#FFF6E2"/>
        <line x1="84" y1="114" x2="116" y2="114" stroke="#7E7A56" stroke-width="2.4" stroke-linecap="round"/>
        <g transform="translate(132, 134)"><circle cx="0" cy="10" r="24" fill="#63381E"/><circle cx="0" cy="10" r="18" fill="#FFFDF5"/><circle cx="0" cy="10" r="12" fill="#E8DCC2"/></g>
      `);
    case 'gingelly-oil':
      return cinematicStage('pr-go', '#24160A', '#6B3E14', '#F7C24E', '#704622', '#321C0A', `
        <ellipse cx="100" cy="160" rx="58" ry="9" fill="#130902" opacity="0.6"/>
        <rect x="80" y="34" width="26" height="14" rx="3.5" fill="#824A24"/>
        <path d="M78 48 H108 L110 68 C122 76 126 88 126 102 V146 A12 12 0 0 1 114 158 H72 A12 12 0 0 1 60 146 V102 C60 88 64 76 76 68 Z" fill="#E69A24"/>
        <rect x="70" y="80" width="9" height="66" rx="4.5" fill="#FFE8A2" opacity="0.68"/>
        <rect x="72" y="104" width="42" height="30" rx="4.5" fill="#FFF6E2"/>
        <ellipse cx="140" cy="154" rx="22" ry="6" fill="#8C4828"/>
        <path d="M122 150 C126 138 154 138 158 150 Z" fill="#2F241C"/>
      `);
    default:
      return getCategoryCardSVG(productId);
  }
}
