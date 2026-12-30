// Draws the sample catalogue's product pictures as SVG: soft, toy-like studio shots on a transparent
// background, so they sit on any tile color. Real photos uploaded in the ERP replace them.

export type CaseStyle = "silicone" | "clear" | "leather" | "marble";
export type Camera = "iphone3" | "iphone2" | "samsung" | "xiaomi";

export type Art =
  | { kind: "case"; color: string; style: CaseStyle; camera: Camera; magsafe?: boolean; tilt?: number }
  | { kind: "screen" }
  | { kind: "charger"; color: string; label: string }
  | { kind: "cable"; color: string; ends: "lightning" | "usbc" }
  | { kind: "earbuds"; color: string }
  | { kind: "headphones"; color: string }
  | { kind: "powerbank"; color: string; magsafe?: boolean }
  | { kind: "carholder"; color: string }
  | { kind: "ring"; color: string }
  | { kind: "strap"; color: string };

function clamp(n: number) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

/** Lightens (amount > 0) or darkens (amount < 0) a #rrggbb color. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => (amount >= 0 ? c + (255 - c) * amount : c * (1 + amount));
  const r = clamp(mix((n >> 16) & 255));
  const g = clamp(mix((n >> 8) & 255));
  const b = clamp(mix(n & 255));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

const svg = (body: string, defs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
<defs>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
  <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="glass" cx=".35" cy=".3" r=".8">
    <stop offset="0" stop-color="#5b6170"/><stop offset=".55" stop-color="#14161c"/><stop offset="1" stop-color="#050608"/>
  </radialGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#f4f5f7"/><stop offset=".5" stop-color="#b9bdc6"/><stop offset="1" stop-color="#e6e8ec"/>
  </linearGradient>
  ${defs}
</defs>
${body}
</svg>`;

const groundShadow = (cx: number, cy: number, rx: number, ry: number, opacity = 0.22) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#1b1420" opacity="${opacity}" filter="url(#soft)"/>`;

const lens = (cx: number, cy: number, r: number, ring: string) =>
  `<circle cx="${cx}" cy="${cy}" r="${r + 7}" fill="${ring}"/>
   <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#glass)"/>
   <circle cx="${cx - r * 0.3}" cy="${cy - r * 0.35}" r="${r * 0.22}" fill="#fff" opacity=".55"/>
   <circle cx="${cx}" cy="${cy}" r="${r * 0.45}" fill="none" stroke="#3a4050" stroke-width="2"/>`;

function cameraBlock(camera: Camera, body: string, rim: string) {
  const x = 284;
  const y = 142;
  switch (camera) {
    case "iphone3":
      return `<rect x="${x}" y="${y}" width="150" height="150" rx="40" fill="${rim}"/>
        <rect x="${x}" y="${y}" width="150" height="150" rx="40" fill="url(#gloss)" opacity=".6"/>
        ${lens(x + 44, y + 44, 24, "#2b2730")}${lens(x + 44, y + 108, 24, "#2b2730")}${lens(x + 106, y + 76, 24, "#2b2730")}
        <circle cx="${x + 110}" cy="${y + 28}" r="9" fill="#fff4d6"/><circle cx="${x + 110}" cy="${y + 124}" r="6" fill="#1b1420" opacity=".6"/>`;
    case "iphone2":
      return `<rect x="${x}" y="${y}" width="140" height="140" rx="38" fill="${rim}"/>
        ${lens(x + 46, y + 46, 25, "#2b2730")}${lens(x + 94, y + 94, 25, "#2b2730")}
        <circle cx="${x + 104}" cy="${y + 36}" r="9" fill="#fff4d6"/>`;
    case "samsung":
      return `${lens(x + 30, y + 30, 26, shade(body, -0.25))}${lens(x + 30, y + 104, 26, shade(body, -0.25))}${lens(x + 30, y + 178, 26, shade(body, -0.25))}
        <circle cx="${x + 92}" cy="${y + 30}" r="9" fill="#fff4d6"/>`;
    case "xiaomi":
      return `<rect x="${x}" y="${y}" width="120" height="200" rx="34" fill="${rim}"/>
        ${lens(x + 60, y + 50, 30, "#2b2730")}${lens(x + 60, y + 128, 22, "#2b2730")}
        <circle cx="${x + 60}" cy="${y + 178}" r="8" fill="#fff4d6"/>`;
  }
}

function phoneCase(a: Extract<Art, { kind: "case" }>) {
  const tilt = a.tilt ?? -8;
  const base = a.style === "marble" ? "#f3f1f4" : a.style === "clear" ? "#d9dbe6" : a.color;
  const rim = a.style === "clear" ? shade(a.color, -0.15) : shade(base, -0.12);
  const defs = `
    <linearGradient id="body" x1="0" y1="0" x2="1" y2=".25">
      <stop offset="0" stop-color="${shade(base, 0.18)}"/><stop offset=".6" stop-color="${base}"/><stop offset="1" stop-color="${shade(base, -0.14)}"/>
    </linearGradient>
    <linearGradient id="phoneBack" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${shade(a.color, 0.15)}"/><stop offset="1" stop-color="${shade(a.color, -0.2)}"/>
    </linearGradient>
    <clipPath id="caseClip"><rect x="250" y="110" width="300" height="580" rx="62"/></clipPath>`;

  let fill = `<rect x="250" y="110" width="300" height="580" rx="62" fill="url(#body)"/>`;
  let extra = "";
  if (a.style === "clear") {
    // The phone shows through: its colored back, then the clear shell with a bright rim.
    fill = `<rect x="262" y="122" width="276" height="556" rx="52" fill="url(#phoneBack)"/>
      <rect x="250" y="110" width="300" height="580" rx="62" fill="#ffffff" opacity=".22"/>
      <rect x="252" y="112" width="296" height="576" rx="60" fill="none" stroke="#ffffff" stroke-width="5" opacity=".85"/>`;
  } else if (a.style === "leather") {
    extra = `<rect x="268" y="128" width="264" height="544" rx="46" fill="none" stroke="${shade(base, 0.35)}" stroke-width="3" stroke-dasharray="10 9" opacity=".9"/>
      <g opacity=".12" fill="#000">${Array.from({ length: 60 }, (_, i) => `<circle cx="${270 + ((i * 53) % 260)}" cy="${140 + ((i * 97) % 540)}" r="2"/>`).join("")}</g>`;
  } else if (a.style === "marble") {
    extra = `<g clip-path="url(#caseClip)" fill="none" stroke-linecap="round">
      <path d="M220 300 C 320 260, 360 380, 470 330 S 600 420, 640 380" stroke="#a9a3b3" stroke-width="5" opacity=".7"/>
      <path d="M200 520 C 300 470, 380 600, 480 540 S 560 610, 620 560" stroke="#c4bfcc" stroke-width="9" opacity=".55"/>
      <path d="M330 120 C 360 220, 300 300, 360 420" stroke="${a.color}" stroke-width="4" opacity=".8"/>
      <path d="M470 420 C 430 520, 520 600, 470 700" stroke="#b8b2c2" stroke-width="3" opacity=".8"/>
    </g>`;
  }
  const magsafe = a.magsafe
    ? `<circle cx="400" cy="420" r="92" fill="none" stroke="#ffffff" stroke-width="7" opacity=".9"/>
       <rect x="396" y="520" width="8" height="40" rx="4" fill="#ffffff" opacity=".9"/>`
    : "";
  const logo = a.style === "clear" || a.magsafe ? "" : `<circle cx="400" cy="420" r="26" fill="${shade(base, -0.08)}" opacity=".6"/>`;

  return svg(
    `${groundShadow(400, 720, 170, 26)}
    <g transform="rotate(${tilt} 400 400)">
      <rect x="244" y="118" width="300" height="580" rx="62" fill="${shade(base, -0.3)}"/>
      ${fill}${extra}${logo}${magsafe}
      ${cameraBlock(a.camera, base, rim)}
      <rect x="250" y="110" width="300" height="580" rx="62" fill="url(#gloss)" opacity=".7"/>
      <rect x="548" y="250" width="8" height="70" rx="4" fill="${shade(base, -0.2)}"/>
      <rect x="548" y="340" width="8" height="110" rx="4" fill="${shade(base, -0.2)}"/>
    </g>`,
    defs,
  );
}

function screenProtector() {
  const sheet = (dx: number, dy: number, rot: number, op: number) => `
    <g transform="translate(${dx} ${dy}) rotate(${rot} 400 400)">
      <rect x="250" y="110" width="300" height="580" rx="56" fill="#cfe6ff" opacity="${op}"/>
      <rect x="250" y="110" width="300" height="580" rx="56" fill="none" stroke="#ffffff" stroke-width="6"/>
      <rect x="350" y="134" width="100" height="26" rx="13" fill="#ffffff" opacity=".7"/>
      <path d="M262 170 L 538 520 L 538 600 L 262 250 Z" fill="#ffffff" opacity=".35"/>
    </g>`;
  return svg(`${groundShadow(400, 720, 170, 22, 0.16)}${sheet(-40, 10, -10, 0.45)}${sheet(40, -10, 6, 0.6)}`);
}

function charger(a: Extract<Art, { kind: "charger" }>) {
  const c = a.color;
  return svg(
    `${groundShadow(400, 690, 200, 28)}
    <rect x="360" y="170" width="22" height="110" rx="11" fill="url(#metal)"/>
    <rect x="418" y="170" width="22" height="110" rx="11" fill="url(#metal)"/>
    <path d="M250 300 Q250 250 300 250 L500 250 Q550 250 550 300 L560 600 Q560 660 500 660 L300 660 Q240 660 240 600 Z" fill="${shade(c, -0.1)}"/>
    <path d="M262 300 Q262 262 300 262 L500 262 Q538 262 538 300 L546 590 Q546 640 500 640 L300 640 Q254 640 254 590 Z" fill="${c}"/>
    <path d="M262 300 Q262 262 300 262 L500 262 Q538 262 538 300 L546 590 Q546 640 500 640 L300 640 Q254 640 254 590 Z" fill="url(#gloss)" opacity=".6"/>
    <rect x="356" y="540" width="88" height="34" rx="17" fill="#1b1420"/>
    <rect x="370" y="551" width="60" height="12" rx="6" fill="#4d4655"/>
    <text x="400" y="440" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="64" fill="${shade(c, -0.35)}" opacity=".55">${a.label}</text>`,
  );
}

function connector(x: number, y: number, rot: number, color: string, tip: "lightning" | "usbc") {
  const head =
    tip === "lightning"
      ? `<rect x="-14" y="-118" width="28" height="56" rx="6" fill="url(#metal)"/>`
      : `<rect x="-22" y="-110" width="44" height="48" rx="16" fill="url(#metal)"/><rect x="-12" y="-100" width="24" height="10" rx="5" fill="#1b1420" opacity=".5"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    ${head}
    <rect x="-30" y="-66" width="60" height="96" rx="20" fill="${color}"/>
    <rect x="-30" y="-66" width="60" height="96" rx="20" fill="url(#gloss)" opacity=".7"/>
    <rect x="-12" y="28" width="24" height="30" rx="8" fill="${shade(color, -0.15)}"/>
  </g>`;
}

function cable(a: Extract<Art, { kind: "cable" }>) {
  const c = a.color;
  const loops = [0, 1, 2, 3]
    .map((i) => `<ellipse cx="${400 + i * 6}" cy="${430 - i * 8}" rx="${190 - i * 14}" ry="${150 - i * 10}" fill="none" stroke="${shade(c, -0.08 * (i % 2))}" stroke-width="22"/>`)
    .join("");
  return svg(
    `${groundShadow(400, 640, 230, 30)}
    ${loops}
    ${[0, 1, 2, 3].map((i) => `<ellipse cx="${400 + i * 6}" cy="${430 - i * 8}" rx="${190 - i * 14}" ry="${150 - i * 10}" fill="none" stroke="#fff" stroke-width="5" opacity=".25" stroke-dasharray="60 900" stroke-dashoffset="${i * 40}"/>`).join("")}
    <path d="M230 470 C 200 380, 230 300, 270 250" fill="none" stroke="${c}" stroke-width="22" stroke-linecap="round"/>
    <path d="M570 440 C 610 380, 600 300, 560 260" fill="none" stroke="${c}" stroke-width="22" stroke-linecap="round"/>
    ${connector(272, 250, -20, c, "usbc")}${connector(560, 260, 18, c, a.ends)}`,
  );
}

function earbuds(a: Extract<Art, { kind: "earbuds" }>) {
  const c = a.color;
  const bud = (x: number, flip: number) => `<g transform="translate(${x} 250) scale(${flip} 1)">
      <rect x="-18" y="60" width="36" height="170" rx="18" fill="${shade(c, -0.04)}"/>
      <ellipse cx="0" cy="40" rx="52" ry="60" fill="${c}"/>
      <ellipse cx="22" cy="30" rx="24" ry="28" fill="#2b2730" opacity=".85"/>
      <ellipse cx="-14" cy="16" rx="18" ry="14" fill="#fff" opacity=".7"/>
      <rect x="-18" y="200" width="36" height="30" rx="14" fill="url(#metal)"/>
    </g>`;
  return svg(
    `${groundShadow(400, 690, 260, 28)}
    <rect x="200" y="420" width="400" height="250" rx="120" fill="${shade(c, -0.08)}"/>
    <rect x="206" y="414" width="388" height="244" rx="116" fill="${c}"/>
    <path d="M214 500 L586 500" stroke="${shade(c, -0.18)}" stroke-width="4"/>
    <rect x="206" y="414" width="388" height="244" rx="116" fill="url(#gloss)" opacity=".7"/>
    <circle cx="400" cy="560" r="8" fill="#5ad19a"/>
    ${bud(300, 1)}${bud(500, -1)}`,
  );
}

function headphones(a: Extract<Art, { kind: "headphones" }>) {
  const c = a.color;
  const cup = (x: number) => `<g>
      <rect x="${x - 70}" y="380" width="140" height="210" rx="64" fill="${shade(c, -0.15)}"/>
      <rect x="${x - 62}" y="372" width="124" height="200" rx="58" fill="${c}"/>
      <rect x="${x - 62}" y="372" width="124" height="200" rx="58" fill="url(#gloss)" opacity=".6"/>
    </g>`;
  return svg(
    `${groundShadow(400, 680, 260, 26)}
    <path d="M220 470 C 200 170, 600 170, 580 470" fill="none" stroke="${shade(c, -0.25)}" stroke-width="40" stroke-linecap="round"/>
    <path d="M220 470 C 200 170, 600 170, 580 470" fill="none" stroke="${c}" stroke-width="30" stroke-linecap="round"/>
    <path d="M250 330 C 300 230, 500 230, 550 330" fill="none" stroke="#fff" stroke-width="6" opacity=".35" stroke-linecap="round"/>
    ${cup(230)}${cup(570)}`,
  );
}

function powerbank(a: Extract<Art, { kind: "powerbank" }>) {
  const c = a.color;
  if (a.magsafe) {
    return svg(
      `${groundShadow(400, 660, 200, 26)}
      <rect x="230" y="190" width="340" height="440" rx="70" fill="${shade(c, -0.15)}"/>
      <rect x="236" y="182" width="328" height="430" rx="66" fill="${c}"/>
      <circle cx="400" cy="380" r="110" fill="none" stroke="#ffffff" stroke-width="8" opacity=".8"/>
      <circle cx="400" cy="380" r="76" fill="${shade(c, -0.06)}"/>
      ${[0, 1, 2, 3].map((i) => `<circle cx="${358 + i * 28}" cy="560" r="7" fill="${i < 3 ? "#5ad19a" : "#ffffff"}" opacity="${i < 3 ? 1 : 0.5}"/>`).join("")}
      <rect x="236" y="182" width="328" height="430" rx="66" fill="url(#gloss)" opacity=".7"/>`,
    );
  }
  return svg(
    `${groundShadow(400, 690, 190, 26)}
    <rect x="276" y="140" width="260" height="540" rx="56" fill="${shade(c, -0.18)}"/>
    <rect x="264" y="130" width="260" height="540" rx="56" fill="${c}"/>
    <rect x="264" y="130" width="260" height="540" rx="56" fill="url(#gloss)" opacity=".65"/>
    <rect x="352" y="146" width="84" height="22" rx="11" fill="#1b1420" opacity=".75"/>
    ${[0, 1, 2, 3].map((i) => `<circle cx="394" cy="${480 + i * 34}" r="9" fill="${i > 0 ? "#5ad19a" : "#ffffff"}" opacity="${i > 0 ? 1 : 0.45}"/>`).join("")}
    <text x="394" y="380" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="40" fill="#fff" opacity=".75">10K</text>`,
  );
}

function carholder(a: Extract<Art, { kind: "carholder" }>) {
  const c = a.color;
  return svg(
    `${groundShadow(400, 700, 200, 24)}
    <rect x="370" y="520" width="60" height="150" rx="20" fill="${shade(c, -0.2)}"/>
    <circle cx="400" cy="520" r="54" fill="${c}"/>
    <circle cx="400" cy="520" r="30" fill="${shade(c, -0.12)}"/>
    <rect x="250" y="190" width="300" height="300" rx="40" fill="${shade(c, -0.05)}"/>
    <rect x="270" y="210" width="260" height="260" rx="30" fill="#2b2730"/>
    <rect x="280" y="220" width="240" height="240" rx="24" fill="#5d5470" opacity=".5"/>
    <path d="M210 260 L250 260 L250 420 L210 420 Q190 420 190 400 L190 280 Q190 260 210 260 Z" fill="${c}"/>
    <path d="M590 260 L550 260 L550 420 L590 420 Q610 420 610 400 L610 280 Q610 260 590 260 Z" fill="${c}"/>
    <rect x="250" y="190" width="300" height="300" rx="40" fill="url(#gloss)" opacity=".5"/>`,
  );
}

function ring(a: Extract<Art, { kind: "ring" }>) {
  const c = a.color;
  return svg(
    `${groundShadow(400, 660, 190, 24)}
    <rect x="290" y="470" width="220" height="150" rx="40" fill="${shade(c, -0.18)}"/>
    <rect x="290" y="460" width="220" height="150" rx="40" fill="${c}"/>
    <rect x="290" y="460" width="220" height="150" rx="40" fill="url(#gloss)" opacity=".6"/>
    <circle cx="400" cy="320" r="150" fill="none" stroke="${shade(c, -0.25)}" stroke-width="44"/>
    <circle cx="400" cy="312" r="150" fill="none" stroke="${c}" stroke-width="38"/>
    <path d="M290 230 A150 150 0 0 1 470 180" fill="none" stroke="#fff" stroke-width="10" opacity=".55" stroke-linecap="round"/>`,
  );
}

function strap(a: Extract<Art, { kind: "strap" }>) {
  const c = a.color;
  return svg(
    `${groundShadow(400, 700, 220, 24)}
    <path d="M400 620 C 140 560, 140 140, 400 140 C 660 140, 660 560, 400 620" fill="none" stroke="${shade(c, -0.2)}" stroke-width="44" stroke-linecap="round"/>
    <path d="M400 612 C 150 552, 150 150, 400 150 C 650 150, 650 552, 400 612" fill="none" stroke="${c}" stroke-width="34" stroke-linecap="round"/>
    <path d="M400 612 C 150 552, 150 150, 400 150 C 650 150, 650 552, 400 612" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="14 12" opacity=".7"/>
    <rect x="356" y="580" width="88" height="70" rx="20" fill="url(#metal)"/>
    <circle cx="400" cy="676" r="22" fill="none" stroke="url(#metal)" stroke-width="10"/>`,
  );
}

export function drawArt(a: Art): string {
  switch (a.kind) {
    case "case":
      return phoneCase(a);
    case "screen":
      return screenProtector();
    case "charger":
      return charger(a);
    case "cable":
      return cable(a);
    case "earbuds":
      return earbuds(a);
    case "headphones":
      return headphones(a);
    case "powerbank":
      return powerbank(a);
    case "carholder":
      return carholder(a);
    case "ring":
      return ring(a);
    case "strap":
      return strap(a);
  }
}
