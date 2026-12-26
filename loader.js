/*
 * Themed loading screens shown while a visitor is sent to one of the live projects.
 * Each scene is an SVG: a static backdrop drawn once, plus a dynamic layer redrawn
 * every frame from a progress value p (0 to 1).
 *
 * Usage in HTML: <a href="https://..." data-loader="ferry|gas|pixel">...</a>
 */
(function () {
    'use strict';

    const W = 1200;
    const H = 560;
    const FONT = "'Space Grotesk', Inter, system-ui, sans-serif";

    // ---------- small helpers ----------
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const easeIn = t => t * t * t;
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    const seg = (p, a, b) => clamp((p - a) / (b - a));
    const f = n => Math.round(n * 10) / 10;

    function rng(seed) {
        let s = seed;
        return () => {
            s = (s * 16807) % 2147483647;
            return (s - 1) / 2147483646;
        };
    }

    function quad(p0, c, p1, t) {
        const u = 1 - t;
        return {
            x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x,
            y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y,
            dx: 2 * u * (c.x - p0.x) + 2 * t * (p1.x - c.x),
            dy: 2 * u * (c.y - p0.y) + 2 * t * (p1.y - c.y)
        };
    }

    function quadLength(p0, c, p1) {
        let len = 0;
        let prev = p0;
        for (let i = 1; i <= 60; i++) {
            const q = quad(p0, c, p1, i / 60);
            len += Math.hypot(q.x - prev.x, q.y - prev.y);
            prev = q;
        }
        return len;
    }

    function stars(count, seed, maxY) {
        const r = rng(seed);
        let out = '';
        for (let i = 0; i < count; i++) {
            const x = f(r() * W);
            const y = f(r() * maxY);
            const rad = f(0.6 + r() * 1.3);
            const d = f(r() * 3);
            out += `<circle class="ld-twinkle" style="animation-delay:-${d}s" cx="${x}" cy="${y}" r="${rad}" fill="#fff" opacity="${f(0.35 + r() * 0.6)}"/>`;
        }
        return out;
    }

    function palm(x, y, h, lean, color = '#0c1f17') {
        const tx = x + lean;
        const ty = y - h;
        let s = `<path d="M${x},${y} Q${f(x + lean * 0.2)},${f(y - h * 0.55)} ${tx},${ty}" stroke="#24170f" stroke-width="${f(h * 0.06)}" fill="none" stroke-linecap="round"/>`;
        const fronds = [-150, -115, -80, -45, -10, 25];
        fronds.forEach((deg, i) => {
            const a = (deg * Math.PI) / 180;
            const len = h * (0.42 + (i % 2) * 0.1);
            const ex = tx + Math.cos(a) * len;
            const ey = ty + Math.sin(a) * len * 0.55 + len * 0.35;
            const cx = tx + Math.cos(a) * len * 0.55;
            const cy = ty + Math.sin(a) * len * 0.55 - len * 0.08;
            s += `<path d="M${tx},${ty} Q${f(cx)},${f(cy)} ${f(ex)},${f(ey)} Q${f(cx + 4)},${f(cy + 8)} ${tx},${f(ty + 3)}" fill="${color}"/>`;
        });
        return s;
    }

    // ======================================================================
    // FERRY: a RoRo ferry crossing a Konkan creek from jetty A to jetty B
    // ======================================================================
    const ferryA = { x: 372, y: 432 };
    const ferryB = { x: 838, y: 440 };
    const ferryC = { x: 605, y: 492 };
    const ferryLen = quadLength(ferryA, ferryC, ferryB);

    function ferryStatic() {
        const r = rng(7);
        let shimmer = '';
        for (let i = 0; i < 34; i++) {
            const x = f(r() * W);
            const y = f(410 + r() * 145);
            const w = f(18 + r() * 60);
            shimmer += `<rect class="ld-drift" style="animation-delay:-${f(r() * 6)}s" x="${x}" y="${y}" width="${w}" height="1.6" rx="0.8" fill="#9cc4ff" opacity="${f(0.06 + r() * 0.14)}"/>`;
        }
        let moonCol = '';
        for (let i = 0; i < 9; i++) {
            const y = 418 + i * 15;
            const w = 56 - i * 4 + (i % 2) * 10;
            moonCol += `<rect class="ld-shimmer" style="animation-delay:-${f(i * 0.37)}s" x="${f(948 - w / 2)}" y="${y}" width="${w}" height="3" rx="1.5" fill="#f6edd0" opacity="${f(0.5 - i * 0.05)}"/>`;
        }
        let houses = '';
        [[960, 352], [1012, 346], [1068, 356], [1122, 348]].forEach(([hx, hy], i) => {
            houses += `<rect x="${hx}" y="${hy}" width="34" height="22" fill="#e9dcc4" opacity="0.85"/>
                <polygon points="${hx - 4},${hy} ${hx + 17},${hy - 14} ${hx + 38},${hy}" fill="#9a3b25"/>
                <rect class="ld-flicker" style="animation-delay:-${i * 0.6}s" x="${hx + 6}" y="${hy + 7}" width="7" height="7" fill="#ffcf6b"/>
                <rect x="${hx + 20}" y="${hy + 7}" width="7" height="7" fill="${i % 2 ? '#ffcf6b' : '#5b4a36'}"/>`;
        });

        return `
        <defs>
            <linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#070b22"/>
                <stop offset="0.5" stop-color="#18204a"/>
                <stop offset="0.8" stop-color="#4b3560"/>
                <stop offset="1" stop-color="#c9775a"/>
            </linearGradient>
            <linearGradient id="fwater" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#2c3d63"/>
                <stop offset="0.35" stop-color="#16244a"/>
                <stop offset="1" stop-color="#070d22"/>
            </linearGradient>
            <linearGradient id="fcliff" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#7a3424"/>
                <stop offset="1" stop-color="#2f130d"/>
            </linearGradient>
            <radialGradient id="fmoon">
                <stop offset="0" stop-color="#fff8e0" stop-opacity="0.55"/>
                <stop offset="1" stop-color="#fff8e0" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="flamp">
                <stop offset="0" stop-color="#ffd27a" stop-opacity="0.9"/>
                <stop offset="1" stop-color="#ffb347" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="fhull" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#2557b8"/>
                <stop offset="1" stop-color="#132c66"/>
            </linearGradient>
        </defs>
        <rect width="${W}" height="400" fill="url(#fsky)"/>
        ${stars(70, 3, 260)}
        <circle cx="948" cy="96" r="90" fill="url(#fmoon)"/>
        <circle cx="948" cy="96" r="24" fill="#f7f0d6"/>
        <circle cx="940" cy="90" r="4" fill="#e6dcbc"/><circle cx="955" cy="104" r="3" fill="#e6dcbc"/>
        <path d="M0,330 C120,290 220,300 330,312 C470,276 600,300 720,296 C860,270 980,290 1200,300 L1200,400 L0,400 Z" fill="#1c2346" opacity="0.9"/>
        <path d="M0,352 C150,330 300,346 430,340 C560,322 690,348 800,344 C930,326 1060,338 1200,332 L1200,400 L0,400 Z" fill="#132a33"/>
        <rect y="398" width="${W}" height="${H - 398}" fill="url(#fwater)"/>
        ${shimmer}
        ${moonCol}
        <!-- left bank -->
        <path d="M0,330 L240,326 C290,330 318,352 330,392 L338,410 L0,412 Z" fill="url(#fcliff)"/>
        <path d="M0,332 C40,318 90,324 130,316 C170,322 210,312 250,326 C285,328 300,336 312,346 L0,346 Z" fill="#0e2a1b"/>
        ${palm(40, 334, 120, -18)}${palm(95, 330, 150, 14)}${palm(160, 328, 105, -8)}${palm(215, 328, 132, 22)}
        <path d="M0,410 L338,410 L330,418 L0,420 Z" fill="#1a0b07" opacity="0.6"/>
        <!-- left jetty -->
        <rect x="246" y="402" width="118" height="11" fill="#9aa1ad"/>
        <rect x="246" y="413" width="118" height="5" fill="#5d636e"/>
        <rect x="262" y="418" width="6" height="18" fill="#3c4048"/><rect x="306" y="418" width="6" height="18" fill="#3c4048"/><rect x="350" y="418" width="6" height="18" fill="#3c4048"/>
        <polygon points="364,402 384,416 384,419 364,413" fill="#7f8692"/>
        <rect x="336" y="356" width="3" height="46" fill="#4a4f59"/>
        <circle cx="337.5" cy="356" r="34" fill="url(#flamp)"/><circle cx="337.5" cy="356" r="4" fill="#ffe1a0"/>
        <rect class="ld-shimmer" x="326" y="430" width="24" height="3" rx="1.5" fill="#ffc46b" opacity="0.5"/>
        <rect class="ld-shimmer" style="animation-delay:-1s" x="330" y="444" width="16" height="2" rx="1" fill="#ffc46b" opacity="0.35"/>
        <!-- right bank -->
        <path d="M1200,338 L930,334 C890,338 866,362 858,398 L850,416 L1200,418 Z" fill="url(#fcliff)"/>
        <path d="M1200,340 C1150,326 1100,334 1050,326 C1010,330 960,322 930,336 C900,338 884,346 874,356 L1200,356 Z" fill="#0e2a1b"/>
        ${houses}
        ${palm(1150, 340, 130, -20)}${palm(1180, 344, 100, 10)}${palm(905, 344, 96, -14)}
        <!-- right jetty -->
        <rect x="836" y="410" width="110" height="11" fill="#9aa1ad"/>
        <rect x="836" y="421" width="110" height="5" fill="#5d636e"/>
        <rect x="850" y="426" width="6" height="18" fill="#3c4048"/><rect x="892" y="426" width="6" height="18" fill="#3c4048"/>
        <polygon points="836,410 816,424 816,427 836,421" fill="#7f8692"/>
        <rect x="860" y="364" width="3" height="46" fill="#4a4f59"/>
        <circle cx="861.5" cy="364" r="34" fill="url(#flamp)"/><circle cx="861.5" cy="364" r="4" fill="#ffe1a0"/>
        <rect class="ld-shimmer" style="animation-delay:-0.5s" x="850" y="440" width="24" height="3" rx="1.5" fill="#ffc46b" opacity="0.5"/>
        <!-- route -->
        <path d="M${ferryA.x},${ferryA.y} Q${ferryC.x},${ferryC.y} ${ferryB.x},${ferryB.y}" fill="none" stroke="#9ccfff" stroke-opacity="0.35" stroke-width="2.5" stroke-dasharray="1 11" stroke-linecap="round"/>
        <!-- markers -->
        <g font-family="${FONT}" font-weight="600" font-size="15">
            <rect x="230" y="296" width="122" height="30" rx="15" fill="rgba(10,16,40,0.78)" stroke="rgba(156,207,255,0.45)"/>
            <circle cx="248" cy="311" r="9" fill="#5ab0ff"/><text x="248" y="316" text-anchor="middle" fill="#071025" font-size="12">A</text>
            <text x="264" y="316" fill="#e8f1ff">Dabhol</text>
            <rect x="840" y="304" width="134" height="30" rx="15" fill="rgba(10,16,40,0.78)" stroke="rgba(156,207,255,0.45)"/>
            <circle cx="858" cy="319" r="9" fill="#ffb347"/><text x="858" y="324" text-anchor="middle" fill="#2a1500" font-size="12">B</text>
            <text x="874" y="324" fill="#e8f1ff">Dhopave</text>
        </g>
        <g class="ld-gulls" fill="none" stroke="#dfe7ff" stroke-width="1.6" stroke-linecap="round" opacity="0.7">
            <path d="M520,150 q6,-6 12,0 q6,-6 12,0"/>
            <path d="M560,128 q5,-5 10,0 q5,-5 10,0"/>
            <path d="M600,160 q4,-4 8,0 q4,-4 8,0"/>
        </g>`;
    }

    function ferryBoat() {
        const car = (x, body, roof) => `
            <rect x="${x}" y="-27" width="28" height="11" rx="4" fill="${body}"/>
            <path d="M${x + 6},-27 L${x + 9},-33 L${x + 20},-33 L${x + 24},-27 Z" fill="${roof}"/>
            <rect x="${x + 10}" y="-32" width="8" height="4" fill="#9fd3ff" opacity="0.8"/>
            <circle cx="${x + 7}" cy="-15" r="3" fill="#111"/><circle cx="${x + 22}" cy="-15" r="3" fill="#111"/>`;
        return `
            <ellipse cx="0" cy="6" rx="96" ry="7" fill="#050914" opacity="0.55"/>
            <path d="M-92,-6 L92,-6 L80,14 L-82,14 Z" fill="url(#fhull)"/>
            <rect x="-94" y="-14" width="188" height="9" fill="#eef2f7"/>
            <rect x="-94" y="-7" width="188" height="2.5" fill="#e0412f"/>
            <polygon points="92,-14 112,-40 117,-38 98,-10" fill="#c3c9d4"/>
            <polygon points="-92,-14 -106,-34 -110,-32 -96,-10" fill="#c3c9d4"/>
            ${car(-80, '#e1463e', '#b8332c')}${car(-46, '#f2c14b', '#c99a2e')}${car(-12, '#e9eef4', '#c4ccd6')}${car(22, '#3f7fd8', '#2b5ea8')}
            <rect x="52" y="-50" width="34" height="36" rx="2" fill="#f3f5f9"/>
            <rect x="48" y="-54" width="42" height="6" rx="2" fill="#d8dde6"/>
            <rect x="56" y="-44" width="8" height="8" fill="#9fd8ff"/><rect x="67" y="-44" width="8" height="8" fill="#9fd8ff"/><rect x="78" y="-44" width="5" height="8" fill="#9fd8ff"/>
            <rect x="66" y="-74" width="2.5" height="20" fill="#aab2bf"/>
            <circle class="ld-blink" cx="67.2" cy="-75" r="3" fill="#ff5a4f"/>
            <circle cx="-90" cy="-16" r="2" fill="#ffd27a"/><circle cx="-30" cy="-16" r="2" fill="#ffd27a"/><circle cx="30" cy="-16" r="2" fill="#ffd27a"/>`;
    }

    function ferryDynamic(p) {
        const u = easeInOut(seg(p, 0.06, 0.94));
        const q = quad(ferryA, ferryC, ferryB, u);
        const ang = (Math.atan2(q.dy, q.dx) * 180) / Math.PI;
        const bob = Math.sin(p * Math.PI * 7) * 1.8;
        const rock = Math.sin(p * Math.PI * 5) * 1.2;
        let wake = '';
        for (let k = 1; k <= 7; k++) {
            const uu = u - k * 0.025;
            if (uu <= 0) break;
            const w = quad(ferryA, ferryC, ferryB, uu);
            wake += `<ellipse cx="${f(w.x - 70)}" cy="${f(w.y + 12)}" rx="${f(10 + k * 7)}" ry="${f(2 + k * 0.6)}" fill="#cfe6ff" opacity="${f(0.32 - k * 0.04)}"/>`;
        }
        const traveled = ferryLen * u;
        const pct = Math.round(p * 100);
        return `
            <path d="M${ferryA.x},${ferryA.y} Q${ferryC.x},${ferryC.y} ${ferryB.x},${ferryB.y}" fill="none" stroke="#7fd8ff" stroke-width="3" stroke-linecap="round"
                stroke-dasharray="${f(ferryLen)}" stroke-dashoffset="${f(ferryLen - traveled)}" opacity="0.9"/>
            ${wake}
            <g transform="translate(${f(q.x)},${f(q.y - 10 + bob)}) rotate(${f(ang * 0.1 + rock)}) scale(0.92)">${ferryBoat()}</g>
            <g transform="translate(${f(q.x)},${f(q.y + 30)}) scale(0.92,-0.45)" opacity="0.12">${ferryBoat()}</g>
            <text x="${W - 28}" y="${H - 24}" text-anchor="end" font-family="${FONT}" font-size="14" fill="#cfe0ff" opacity="0.75">${pct}% of the crossing</text>`;
    }

    // ======================================================================
    // GAS: a delivery worker loads LPG cylinders onto a truck, which drives off
    // ======================================================================
    const GAS_LOAD_END = 0.72;
    const GAS_TRIPS = 4;
    const stackSlots = [[150, 0], [178, 0], [206, 0], [234, 0], [164, -46], [192, -46]];
    const bedSlots = [[652, 0], [680, 0], [708, 0], [736, 0]];

    function cylinder(x, y, s = 1) {
        return `<g transform="translate(${f(x)},${f(y)}) scale(${s})">
            <rect x="-11" y="-44" width="22" height="42" rx="9" fill="url(#gcyl)"/>
            <rect x="-11" y="-6" width="22" height="6" rx="2" fill="#7c1210"/>
            <rect x="-6" y="-52" width="12" height="9" rx="3" fill="#b9c0c9"/>
            <rect x="-2" y="-56" width="4" height="5" fill="#8a929c"/>
            <rect x="-7" y="-38" width="4" height="26" rx="2" fill="#ff8a7e" opacity="0.45"/>
        </g>`;
    }

    function gasStatic() {
        let lane = '';
        for (let x = 0; x < W; x += 80) lane += `<rect x="${x}" y="518" width="44" height="4" rx="2" fill="#f2d26b" opacity="0.55"/>`;
        let skyline = '';
        const r = rng(11);
        for (let x = 420; x < W; x += 34) {
            const h = 30 + r() * 70;
            skyline += `<rect x="${x}" y="${f(400 - h)}" width="30" height="${f(h)}" fill="#2a2d4c"/>`;
            if (r() > 0.4) skyline += `<rect class="ld-flicker" style="animation-delay:-${f(r() * 4)}s" x="${x + 8}" y="${f(400 - h + 10)}" width="5" height="5" fill="#ffcf6b" opacity="0.8"/>`;
        }
        return `
        <defs>
            <linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#121a3a"/>
                <stop offset="0.55" stop-color="#3c3f6e"/>
                <stop offset="0.85" stop-color="#c7766a"/>
                <stop offset="1" stop-color="#f3a86a"/>
            </linearGradient>
            <radialGradient id="gsun">
                <stop offset="0" stop-color="#ffe2a8" stop-opacity="0.95"/>
                <stop offset="0.4" stop-color="#ffc277" stop-opacity="0.5"/>
                <stop offset="1" stop-color="#ffb066" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="gwall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#8d8479"/>
                <stop offset="1" stop-color="#5a544e"/>
            </linearGradient>
            <linearGradient id="gcyl" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#9c1814"/>
                <stop offset="0.35" stop-color="#e0362f"/>
                <stop offset="1" stop-color="#8a1411"/>
            </linearGradient>
            <radialGradient id="ginside">
                <stop offset="0" stop-color="#ffcc7a" stop-opacity="0.55"/>
                <stop offset="1" stop-color="#1a1a22" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="gcab" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#f4f7fb"/>
                <stop offset="1" stop-color="#c6ced9"/>
            </linearGradient>
        </defs>
        <rect width="${W}" height="420" fill="url(#gsky)"/>
        ${stars(30, 5, 140)}
        <circle cx="1010" cy="402" r="140" fill="url(#gsun)"/>
        <circle cx="1010" cy="402" r="44" fill="#ffd79a"/>
        ${skyline}
        <rect y="400" width="${W}" height="${H - 400}" fill="#2a2b33"/>
        <rect y="400" width="${W}" height="8" fill="#3a3b45"/>
        <rect y="478" width="${W}" height="82" fill="#1b1c22"/>
        ${lane}
        <!-- godown -->
        <rect x="40" y="250" width="350" height="170" fill="url(#gwall)"/>
        <polygon points="26,254 215,196 404,254" fill="#4d525e"/>
        ${Array.from({ length: 18 }, (_, i) => `<line x1="${40 + i * 20}" y1="${f(250 - (i < 9 ? i * 6.1 : (17 - i) * 6.1))}" x2="${40 + i * 20}" y2="254" stroke="#3b3f49" stroke-width="2"/>`).join('')}
        <rect x="112" y="300" width="200" height="120" fill="#17171d"/>
        <ellipse cx="212" cy="380" rx="120" ry="70" fill="url(#ginside)"/>
        <rect x="112" y="296" width="200" height="8" fill="#6e6a64"/>
        ${Array.from({ length: 6 }, (_, i) => `<rect x="112" y="${266 + i * 0}" width="0" height="0"/>`).join('')}
        <rect x="128" y="262" width="168" height="28" rx="3" fill="#b3261e"/>
        <text x="212" y="282" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="16" fill="#fff" letter-spacing="1">GasPro · LPG</text>
        ${Array.from({ length: 10 }, (_, i) => `<rect x="${112 + i * 20}" y="412" width="10" height="8" fill="${i % 2 ? '#1b1b1b' : '#f2c230'}"/>`).join('')}
        <rect x="330" y="330" width="40" height="70" rx="3" fill="#3a3630"/>
        <circle cx="356" cy="364" r="3" fill="#c9b27a"/>
        <rect x="320" y="270" width="54" height="34" fill="#2f3542"/><rect x="324" y="274" width="46" height="26" fill="#ffd38a" opacity="0.55"/>`;
    }

    function worker(x, legPhase, carrying, wave) {
        const sw = Math.sin(legPhase) * 22;
        const arm = wave ? -140 + Math.sin(wave) * 25 : (carrying ? -160 : -Math.sin(legPhase) * 18);
        return `<g transform="translate(${f(x)},470)">
            <ellipse cx="0" cy="2" rx="18" ry="4" fill="#000" opacity="0.35"/>
            <g transform="translate(-3,-34) rotate(${f(sw)})"><rect x="-4" y="0" width="8" height="32" rx="3" fill="#2f3b55"/><rect x="-5" y="29" width="12" height="6" rx="2" fill="#141414"/></g>
            <g transform="translate(3,-34) rotate(${f(-sw)})"><rect x="-4" y="0" width="8" height="32" rx="3" fill="#36446a"/><rect x="-5" y="29" width="12" height="6" rx="2" fill="#141414"/></g>
            <rect x="-12" y="-74" width="24" height="42" rx="6" fill="#b08a4d"/>
            <rect x="-12" y="-50" width="24" height="5" fill="#f2c230" opacity="0.85"/>
            ${carrying ? cylinder(2, -78, 0.9) : ''}
            <g transform="translate(8,-70) rotate(${f(arm)})"><rect x="-3.5" y="0" width="7" height="28" rx="3.5" fill="#a07d45"/><circle cx="0" cy="29" r="4" fill="#c68e5a"/></g>
            <g transform="translate(-8,-70) rotate(${f(carrying ? 160 : Math.sin(legPhase) * 18)})"><rect x="-3.5" y="0" width="7" height="28" rx="3.5" fill="#9a7640"/><circle cx="0" cy="29" r="4" fill="#c68e5a"/></g>
            <rect x="-4" y="-80" width="8" height="8" fill="#c68e5a"/>
            <circle cx="0" cy="-90" r="11" fill="#c68e5a"/>
            <path d="M-12,-92 Q0,-108 12,-92 L15,-90 L-12,-90 Z" fill="#1f3f8f"/>
            <rect x="2" y="-92" width="14" height="3" rx="1.5" fill="#1f3f8f"/>
            <circle cx="4" cy="-89" r="1.4" fill="#1a1a1a"/>
        </g>`;
    }

    function truck(dx, wheelRot) {
        const wheel = (cx) => `<g transform="translate(${cx},470) rotate(${f(wheelRot)})">
            <circle r="21" fill="#121214"/><circle r="12" fill="#9aa3ad"/><circle r="4" fill="#4a5058"/>
            ${[0, 60, 120].map(a => `<rect x="-1.5" y="-11" width="3" height="22" fill="#6d757f" transform="rotate(${a})"/>`).join('')}
        </g>`;
        return `<g transform="translate(${f(dx)},0)">
            <ellipse cx="780" cy="492" rx="190" ry="9" fill="#000" opacity="0.4"/>
            <rect x="620" y="452" width="330" height="16" fill="#1a1b1f"/>
            <rect x="624" y="444" width="200" height="12" fill="#6b4a2a"/>
            <rect x="624" y="388" width="6" height="58" fill="#c7ccd4"/><rect x="818" y="388" width="6" height="58" fill="#c7ccd4"/>
            <rect x="624" y="388" width="200" height="5" fill="#c7ccd4"/><rect x="624" y="414" width="200" height="4" fill="#aeb5bf"/>
            ${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${652 + i * 24}" y="388" width="3" height="58" fill="#aeb5bf"/>`).join('')}
            <path d="M826,452 L826,392 Q826,382 836,382 L888,382 Q900,382 906,394 L930,428 L944,432 Q952,434 952,442 L952,456 L826,456 Z" fill="url(#gcab)"/>
            <path d="M876,390 L898,390 Q902,390 905,395 L924,426 L876,426 Z" fill="#8fc6e8"/>
            <path d="M880,394 L896,394 L902,404 L880,416 Z" fill="#d7efff" opacity="0.55"/>
            <rect x="836" y="392" width="34" height="28" rx="3" fill="#8fc6e8"/>
            <rect x="826" y="428" width="126" height="9" fill="#f28c28"/>
            <rect x="870" y="398" width="2" height="54" fill="#9aa3ad"/>
            <rect x="944" y="438" width="10" height="8" rx="2" fill="#ffe7a0"/>
            <circle cx="950" cy="442" r="22" fill="#ffe7a0" opacity="0.18"/>
            <rect x="944" y="452" width="12" height="7" fill="#3b3f47"/>
            ${wheel(672)}${wheel(722)}${wheel(904)}
        </g>`;
    }

    function gasDynamic(p) {
        const loadP = seg(p, 0, GAS_LOAD_END);
        const tripF = loadP * GAS_TRIPS;
        const trip = Math.min(GAS_TRIPS - 1, Math.floor(tripF));
        const tp = loadP >= 1 ? 1 : tripF - trip;
        const loaded = loadP >= 1 ? GAS_TRIPS : trip + (tp > 0.5 ? 1 : 0);
        const removed = loadP >= 1 ? GAS_TRIPS : trip + (tp > 0.05 ? 1 : 0);

        const startX = 262;
        const truckX = 610;
        let wx;
        let carrying = false;
        let legs = 0;
        if (loadP < 1) {
            if (tp < 0.45) { wx = lerp(startX, truckX, easeInOut(tp / 0.45)); carrying = tp > 0.05; legs = tp * 60; }
            else if (tp < 0.55) { wx = truckX; carrying = tp < 0.5; legs = 0; }
            else { wx = lerp(truckX, startX, easeInOut((tp - 0.55) / 0.45)); legs = tp * 60; }
        } else {
            wx = lerp(truckX, 520, easeOut(seg(p, GAS_LOAD_END, GAS_LOAD_END + 0.08)));
        }
        const driveP = easeIn(seg(p, GAS_LOAD_END + 0.04, 1));
        const dx = driveP * 760;
        const wheelRot = (dx / 21) * (180 / Math.PI);

        let stack = '';
        stackSlots.forEach(([sx, sy], i) => {
            if (i >= stackSlots.length - removed) return;
            stack += cylinder(sx, 420 + sy);
        });
        let bed = '';
        bedSlots.forEach(([bx], i) => {
            if (i < loaded) bed += cylinder(bx + dx, 444);
        });
        // cylinder being lifted into the bed
        let lift = '';
        if (loadP < 1 && tp >= 0.45 && tp < 0.5) {
            const k = (tp - 0.45) / 0.05;
            const [bx] = bedSlots[trip];
            lift = cylinder(lerp(truckX + 4, bx, k), lerp(392, 444, easeIn(k)));
        }
        let smoke = '';
        if (p > GAS_LOAD_END) {
            for (let i = 0; i < 6; i++) {
                const age = ((p - GAS_LOAD_END) * 14 + i * 0.4) % 2.4;
                smoke += `<circle cx="${f(612 + dx - age * 40)}" cy="${f(462 - age * 18)}" r="${f(5 + age * 9)}" fill="#c9ccd6" opacity="${f(Math.max(0, 0.35 - age * 0.14))}"/>`;
            }
        }
        const wave = p > GAS_LOAD_END + 0.06 ? p * 40 : 0;
        const label = loadP < 1 ? `Loading cylinder ${Math.min(GAS_TRIPS, trip + 1)} of ${GAS_TRIPS}` : 'Out for delivery';
        return `
            ${stack}
            ${smoke}
            ${truck(dx, wheelRot)}
            ${bed}
            ${lift}
            ${worker(wx, legs, carrying, wave)}
            <text x="${W - 28}" y="${H - 24}" text-anchor="end" font-family="${FONT}" font-size="14" fill="#ffe1c2" opacity="0.8">${label}</text>`;
    }

    // ======================================================================
    // PIXEL: you walk into a pixel-art office and sit at your desk
    // ======================================================================
    const U = 8; // one pixel-art cell
    const px = (x, y, w, h, c, extra = '') => `<rect x="${x * U}" y="${y * U}" width="${w * U}" height="${h * U}" fill="${c}" ${extra}/>`;

    function sprite(map, palette, ox, oy, flip = false) {
        let s = '';
        const wd = map[0].length;
        map.forEach((row, y) => {
            for (let x = 0; x < row.length; x++) {
                const ch = row[x];
                if (ch === '.') continue;
                const xx = flip ? wd - 1 - x : x;
                s += px(ox + xx, oy + y, 1, 1, palette[ch]);
            }
        });
        return s;
    }

    const WALK_A = [
        '..hhhh..',
        '.hhhhhh.',
        '.hssssh.',
        '.sessse.',
        '..ssss..',
        '.tttttt.',
        'sttttttc',
        's.tttt.s',
        '..pppp..',
        '..p..p..',
        '.bb..p..',
        '.....bb.'
    ];
    const WALK_B = [
        '..hhhh..',
        '.hhhhhh.',
        '.hssssh.',
        '.sessse.',
        '..ssss..',
        '.tttttt.',
        'sttttttc',
        's.tttt.s',
        '..pppp..',
        '..p..p..',
        '..p..bb.',
        '.bb.....'
    ];
    const SIT = [
        '..hhhh..',
        '.hhhhhh.',
        '.hssssh.',
        '.sessse.',
        '..ssss..',
        '.tttttt.',
        'sttttttc',
        's.tttt.s'
    ];
    const pal = (shirt, hair = '#3b2a20') => ({ h: hair, s: '#f1c27d', e: '#1b1b1b', t: shirt, c: shirt, p: '#2b3a55', b: '#111' });

    function desk(x, y, on, accent = '#4ade80') {
        return px(x, y, 12, 2, '#8b5a2b') + px(x, y + 2, 12, 1, '#5e3b1c') + px(x + 1, y + 3, 1, 3, '#5e3b1c') + px(x + 10, y + 3, 1, 3, '#5e3b1c') +
            px(x + 3, y - 5, 6, 5, '#0d1117') + px(x + 4, y - 4, 4, 3, on ? accent : '#1c2533') + px(x + 5, y, 2, 1, '#30363d') +
            px(x + 9, y - 1, 2, 1, '#e5e7eb');
    }

    function pixelStatic() {
        let floor = '';
        for (let y = 18; y < 70; y += 4) {
            for (let x = 0; x < 150; x += 4) {
                floor += px(x, y, 4, 4, (x / 4 + (y - 18) / 4) % 2 ? '#2c3851' : '#222b3e');
            }
        }
        let sky = '';
        const r = rng(21);
        const winX = [15, 30, 53, 68];
        for (let i = 0; i < 26; i++) sky += px(winX[i % 4] + Math.floor(r() * 13), 3 + Math.floor(r() * 10), 1, 1, '#ffffff', `opacity="${f(0.4 + r() * 0.6)}" class="ld-twinkle" style="animation-delay:-${f(r() * 3)}s"`);
        const others = [
            { x: 33, shirt: '#f59e0b', dot: '#f59e0b' },
            { x: 81, shirt: '#ec4899', dot: '#4ade80' }
        ];
        let seated = '';
        others.forEach(o => {
            seated += desk(o.x - 2, 30, true, o.dot === '#4ade80' ? '#4ade80' : '#60a5fa');
            seated += px(o.x + 1, 38, 6, 2, '#374151') + px(o.x + 3, 40, 2, 4, '#374151');
            seated += `<g class="ld-bob">${sprite(SIT, pal(o.shirt), o.x, 31)}</g>`;
            seated += `<g class="ld-pulse">${px(o.x + 3, 27, 2, 2, o.dot)}</g>`;
        });
        let meet = '';
        [[112, 30], [124, 30], [112, 40], [124, 40]].forEach(([mx, my], i) => {
            meet += sprite(SIT, pal(['#60a5fa', '#a78bfa', '#34d399', '#f87171'][i]), mx + (i % 2 ? 4 : 0), my - 4);
        });
        return `
        <rect width="${W}" height="${H}" fill="#0b0f17"/>
        ${px(0, 0, 150, 18, '#172033')}
        ${px(14, 2, 30, 12, '#0a1530')}${px(52, 2, 30, 12, '#0a1530')}
        ${sky}
        ${px(14, 2, 30, 1, '#3b4a66')}${px(52, 2, 30, 1, '#3b4a66')}${px(29, 2, 1, 12, '#3b4a66')}${px(67, 2, 1, 12, '#3b4a66')}
        ${px(22, 4, 3, 3, '#fdf1c7')}
        ${px(0, 17, 150, 1, '#3b4a66')}
        ${floor}
        ${px(90, 4, 10, 12, '#5e3b1c')}${px(91, 5, 2, 4, '#e11d48')}${px(93, 5, 2, 4, '#2563eb')}${px(95, 5, 3, 4, '#16a34a')}${px(91, 10, 3, 5, '#f59e0b')}${px(94, 10, 4, 5, '#8b5cf6')}
        ${px(0, 6, 8, 12, '#3f2a1a')}${px(1, 7, 6, 11, '#5e3b1c')}${px(5, 12, 1, 1, '#facc15')}
        <!-- meeting room -->
        ${px(106, 22, 40, 28, '#2b3a55', 'opacity="0.55"')}
        ${px(106, 22, 40, 1, '#7dd3fc', 'opacity="0.7"')}${px(106, 22, 1, 28, '#7dd3fc', 'opacity="0.7"')}${px(145, 22, 1, 28, '#7dd3fc', 'opacity="0.7"')}${px(106, 49, 40, 1, '#7dd3fc', 'opacity="0.7"')}
        ${meet}
        ${px(114, 34, 24, 4, '#8b5a2b')}${px(114, 38, 24, 1, '#5e3b1c')}
        <g class="ld-pulse">${px(124, 24, 4, 2, '#60a5fa')}</g>
        <!-- coffee corner -->
        ${px(6, 52, 18, 3, '#6b4423')}${px(6, 55, 18, 8, '#4a2f18')}${px(8, 47, 5, 5, '#9ca3af')}${px(9, 48, 3, 2, '#111827')}${px(15, 50, 2, 2, '#f5f5f4')}
        <g class="ld-steam">${px(15, 47, 1, 2, '#e5e7eb', 'opacity="0.6"')}${px(16, 45, 1, 2, '#e5e7eb', 'opacity="0.4"')}</g>
        <!-- plants -->
        ${px(140, 58, 4, 4, '#b45309')}${px(139, 53, 6, 5, '#16a34a')}${px(141, 51, 2, 2, '#22c55e')}
        ${px(46, 21, 3, 3, '#b45309')}${px(45, 17, 5, 4, '#16a34a')}
        ${seated}
        ${desk(55, 30, false)}
        ${px(58, 38, 6, 2, '#374151')}${px(60, 40, 2, 4, '#374151')}
        <g font-family="'Courier New', monospace" font-weight="700" font-size="14" fill="#86efac">
            <text x="${8 * U}" y="${66.5 * U}">PIXEL OFFICE</text>
        </g>`;
    }

    function pixelDynamic(p) {
        const walk = seg(p, 0.06, 0.8);
        const pathA = { x: -9, y: 54 };
        const pathB = { x: 57, y: 54 };
        const pathC = { x: 57, y: 33 };
        const d1 = pathB.x - pathA.x;
        const d2 = pathB.y - pathC.y;
        const dist = walk * (d1 + d2);
        let x;
        let y;
        if (dist < d1) { x = pathA.x + dist; y = pathA.y; }
        else { x = pathB.x; y = pathB.y - (dist - d1); }
        x = Math.round(x);
        y = Math.round(y);
        const seated = p >= 0.8;
        const frame = Math.floor(p * 40) % 2 ? WALK_A : WALK_B;
        const you = pal('#8ea8ff', '#1f2937');
        let s = '';
        if (seated) {
            s += desk(55, 30, true, '#8ea8ff');
            s += sprite(SIT, you, 58, 31);
            const pop = easeOut(seg(p, 0.82, 0.92));
            s += px(60, 27, 2, 2, '#4ade80', `opacity="${f(pop)}"`);
            s += `<circle cx="${61 * U}" cy="${28 * U}" r="${f(8 + pop * 18)}" fill="none" stroke="#4ade80" stroke-width="3" opacity="${f(0.6 * (1 - pop))}"/>`;
            if (p > 0.86) {
                s += px(66, 21, 16, 5, '#f8fafc') + px(67, 26, 2, 1, '#f8fafc');
                s += `<text x="${67.5 * U}" y="${24.6 * U}" font-family="'Courier New', monospace" font-weight="700" font-size="15" fill="#0b0f17">Hi team!</text>`;
            }
        } else {
            s += px(x + 1, y + 12, 6, 1, '#000', 'opacity="0.35"');
            s += sprite(frame, you, x, y);
            s += px(x + 3, y - 3, 2, 2, '#8ea8ff');
        }
        const label = p < 0.8 ? 'Walking to your desk' : 'You are in the office';
        return `${s}<text x="${W - 28}" y="${H - 24}" text-anchor="end" font-family="'Courier New', monospace" font-weight="700" font-size="14" fill="#86efac">${label}</text>`;
    }

    // ======================================================================
    const SCENES = {
        ferry: {
            duration: 3800,
            bg: '#070b22',
            title: 'Setting sail for {host}',
            sub: 'SSMSPL ferry ticketing · Dabhol to Dhopave',
            stat: ferryStatic,
            dyn: ferryDynamic
        },
        gas: {
            duration: 4600,
            bg: '#121a3a',
            title: 'Taking you to {host}',
            sub: 'GasPro · loading today’s cylinder deliveries',
            stat: gasStatic,
            dyn: gasDynamic
        },
        pixel: {
            duration: 3800,
            bg: '#0b0f17',
            title: 'Opening {host}',
            sub: 'PixelOffice · walking into the office',
            stat: pixelStatic,
            dyn: pixelDynamic,
            pixelated: true
        }
    };

    function frameSVG(name, p) {
        const sc = SCENES[name];
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${sc.stat()}<g>${sc.dyn(p)}</g></svg>`;
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { frameSVG, SCENES };
        return;
    }

    // ---------- browser wiring ----------
    let overlay = null;
    let raf = 0;
    let timer = 0;

    function build() {
        overlay = document.createElement('div');
        overlay.className = 'ld-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-live', 'polite');
        overlay.innerHTML = `
            <div class="ld-card">
                <div class="ld-stage"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="ld-static"></g><g class="ld-dyn"></g></svg></div>
                <div class="ld-meta">
                    <div class="ld-text">
                        <p class="ld-title"></p>
                        <p class="ld-sub"></p>
                    </div>
                    <div class="ld-actions">
                        <button type="button" class="ld-cancel">Stay here</button>
                        <a class="ld-go" href="#">Go now →</a>
                    </div>
                </div>
                <div class="ld-bar"><span></span></div>
            </div>`;
        document.body.appendChild(overlay);
        overlay.querySelector('.ld-cancel').addEventListener('click', close);
        overlay.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    }

    function close() {
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        if (!overlay) return;
        overlay.classList.remove('ld-show');
        document.documentElement.classList.remove('ld-lock');
    }

    function open(name, url) {
        if (!overlay) build();
        const sc = SCENES[name];
        const host = new URL(url).host.replace(/^www\./, '');
        const svg = overlay.querySelector('svg');
        const dyn = overlay.querySelector('.ld-dyn');
        const bar = overlay.querySelector('.ld-bar span');
        overlay.querySelector('.ld-static').innerHTML = sc.stat();
        overlay.querySelector('.ld-title').textContent = sc.title.replace('{host}', host);
        overlay.querySelector('.ld-sub').textContent = sc.sub;
        overlay.querySelector('.ld-go').href = url;
        overlay.style.setProperty('--ld-bg', sc.bg);
        svg.classList.toggle('ld-pixelated', !!sc.pixelated);
        document.documentElement.classList.add('ld-lock');
        requestAnimationFrame(() => overlay.classList.add('ld-show'));
        overlay.querySelector('.ld-cancel').focus({ preventScroll: true });

        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const duration = reduce ? 900 : sc.duration;
        const t0 = performance.now();
        const go = () => window.location.assign(url);

        const tick = now => {
            const p = clamp((now - t0) / duration);
            dyn.innerHTML = sc.dyn(reduce ? 1 : p);
            bar.style.transform = `scaleX(${p})`;
            if (p < 1) raf = requestAnimationFrame(tick);
            else timer = setTimeout(go, 250);
        };
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        raf = requestAnimationFrame(tick);
    }

    document.addEventListener('click', e => {
        const link = e.target.closest('a[data-loader]');
        if (!link) return;
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const name = link.dataset.loader;
        if (!SCENES[name]) return;
        e.preventDefault();
        open(name, link.href);
    });

    // Coming back with the browser's Back button: don't leave the overlay up.
    window.addEventListener('pageshow', close);
})();
