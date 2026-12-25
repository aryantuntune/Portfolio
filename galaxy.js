// Interactive 3D galaxy behind the whole page.
// Mouse or finger strokes scatter the stars, stars light up near the pointer,
// the view leans towards it, and scrolling tilts, turns and shakes the galaxy.
(function () {
    const canvas = document.getElementById('galaxy');
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: true });
    if (!gl) return; // the CSS background remains

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const small = window.matchMedia('(max-width: 768px)').matches;

    const GALAXY = small ? 11000 : 26000; // stars in the spiral
    const SKY = small ? 700 : 1800;       // distant background stars
    const TOTAL = GALAXY + SKY;

    const home = new Float32Array(TOTAL * 3);  // resting place
    const colour = new Float32Array(TOTAL * 3);
    const size = new Float32Array(TOTAL);
    const alpha = new Float32Array(TOTAL);
    const weight = new Float32Array(TOTAL);    // heavy stars move less
    const phase = new Float32Array(TOTAL);
    const shift = new Float32Array(TOTAL * 2); // screen offset from home
    const speed = new Float32Array(TOTAL * 2);
    const out = new Float32Array(TOTAL * 7);   // x, y, size, r, g, b, a

    const rand = (min, max) => min + Math.random() * (max - min);
    const bell = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
    const TINTS = {
        blue: [0.55, 0.70, 1.0],
        ice: [0.82, 0.90, 1.0],
        violet: [0.70, 0.55, 1.0],
        rose: [1.0, 0.62, 0.80],
        cyan: [0.45, 0.88, 1.0]
    };

    function star(i, x, y, z, tint, s, a) {
        home.set([x, y, z], i * 3);
        colour.set(tint, i * 3);
        size[i] = s;
        alpha[i] = a;
        weight[i] = rand(0.6, 2.2);
        phase[i] = rand(0, Math.PI * 2);
    }

    function build() {
        const arms = 4;
        const pick = () => {
            const n = Math.random();
            return n < 0.36 ? TINTS.blue : n < 0.66 ? TINTS.ice : n < 0.82 ? TINTS.violet : n < 0.91 ? TINTS.cyan : TINTS.rose;
        };
        // A point on a spiral arm; r runs from the core (0) to the rim (1)
        const onArm = (arm, r) => (arm / arms) * Math.PI * 2 + Math.log(r / 0.08) * 2.3;
        const knots = Array.from({ length: 70 }, (_, k) => {
            const r = rand(0.18, 1);
            const a = onArm(k % arms, r) + bell() * 0.08;
            return [Math.cos(a) * r, Math.sin(a) * r, rand(0.012, 0.035)];
        });

        for (let i = 0; i < GALAXY; i++) {
            const n = Math.random();
            let x, y, z, tint = pick(), s = rand(1, 2.3), a = rand(0.45, 0.95);
            if (n < 0.16) {                       // core
                const r = Math.abs(bell()) * 0.24;
                const angle = rand(0, Math.PI * 2);
                x = Math.cos(angle) * r;
                y = Math.sin(angle) * r;
                z = bell() * 0.07 * (1 - r * 3);
                tint = Math.random() < 0.5 ? TINTS.ice : TINTS.violet;
                a *= 0.7;
            } else if (n < 0.36) {                // bright knots along the arms
                const [kx, ky, spread] = knots[i % knots.length];
                x = kx + bell() * spread * 1.6;
                y = ky + bell() * spread * 1.6;
                z = bell() * spread;
                s = rand(1.2, 3);
            } else if (n < 0.86) {                // arms
                const r = 0.08 + Math.pow(Math.random(), 1.15) * 0.95;
                const angle = onArm(i % arms, r) + bell() * 0.34;
                x = Math.cos(angle) * r + bell() * 0.025;
                y = Math.sin(angle) * r + bell() * 0.025;
                z = bell() * 0.045;
            } else {                              // thin dust between them
                const r = Math.sqrt(Math.random()) * 1.15;
                const angle = rand(0, Math.PI * 2);
                x = Math.cos(angle) * r;
                y = Math.sin(angle) * r;
                z = bell() * 0.08;
                a *= 0.45;
                s *= 0.8;
            }
            if (Math.random() < 0.006) { s = rand(4, 6.5); a = 1; }
            star(i, x, y, z, tint, s, a);
        }
        for (let i = GALAXY; i < TOTAL; i++) {
            // sky positions are fractions of the screen; z is depth
            star(i, Math.random(), Math.random(), rand(0.15, 1), Math.random() < 0.7 ? TINTS.ice : TINTS.violet, rand(0.8, 2), rand(0.25, 0.85));
        }
    }

    function program() {
        const compile = (type, source) => {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            return shader;
        };
        const p = gl.createProgram();
        gl.attachShader(p, compile(gl.VERTEX_SHADER, `
            attribute vec2 position; attribute float diameter; attribute vec4 tint;
            uniform vec2 screen; uniform float ratio;
            varying vec4 colour;
            void main() {
                colour = tint;
                gl_PointSize = diameter * ratio * 2.6;
                gl_Position = vec4(position.x / screen.x * 2.0 - 1.0, 1.0 - position.y / screen.y * 2.0, 0.0, 1.0);
            }`));
        gl.attachShader(p, compile(gl.FRAGMENT_SHADER, `
            precision mediump float;
            varying vec4 colour;
            void main() {
                float d = length(gl_PointCoord - 0.5) * 2.0;
                float core = 1.0 - smoothstep(0.22, 0.42, d);
                float halo = max(0.0, 1.0 - d);
                float light = (core + halo * halo * 0.35) * colour.a;
                gl_FragColor = vec4(colour.rgb * light, light);
            }`));
        gl.linkProgram(p);
        return p;
    }

    const shaders = program();
    gl.useProgram(shaders);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    [['position', 2, 0], ['diameter', 1, 2], ['tint', 4, 3]].forEach(([name, n, offset]) => {
        const at = gl.getAttribLocation(shaders, name);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, n, gl.FLOAT, false, 28, offset * 4);
    });
    const screenAt = gl.getUniformLocation(shaders, 'screen');
    const ratioAt = gl.getUniformLocation(shaders, 'ratio');
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE); // stars add their light

    let width = 0, height = 0;
    function resize() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(screenAt, width, height);
        gl.uniform1f(ratioAt, ratio);
    }

    const pointer = { x: -1e4, y: -1e4, lastX: -1e4, lastY: -1e4, on: false };
    const lean = { x: 0, y: 0 };
    let scroll = window.scrollY, seenScroll = window.scrollY;
    let burst = null;

    function move(e) {
        if (!pointer.on) { pointer.lastX = e.clientX; pointer.lastY = e.clientY; }
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.on = true;
    }
    const leave = () => { pointer.on = false; };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', (e) => {
        move(e);
        burst = { x: e.clientX, y: e.clientY };
    }, { passive: true });
    window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') leave(); });
    window.addEventListener('pointercancel', leave);
    document.documentElement.addEventListener('pointerleave', leave);
    // Touch scrolling cancels pointer events, so follow the finger separately
    window.addEventListener('touchmove', (e) => move(e.touches[0]), { passive: true });
    window.addEventListener('touchend', leave, { passive: true });

    function frame(dt, seconds) {
        // Pointer stroke since the last frame
        const sx = pointer.lastX, sy = pointer.lastY;
        let kx = pointer.on ? pointer.x - sx : 0;
        let ky = pointer.on ? pointer.y - sy : 0;
        const length2 = kx * kx + ky * ky;
        const stroke = Math.sqrt(length2);
        if (stroke > 80) { kx *= 80 / stroke; ky *= 80 / stroke; }
        const lineX = pointer.x - sx, lineY = pointer.y - sy;
        pointer.lastX = pointer.x;
        pointer.lastY = pointer.y;

        const leanX = pointer.on ? pointer.x / width - 0.5 : 0;
        const leanY = pointer.on ? pointer.y / height - 0.5 : 0;
        lean.x += (leanX - lean.x) * Math.min(1, dt * 3);
        lean.y += (leanY - lean.y) * Math.min(1, dt * 3);

        // Scrolling: ease towards the page position, and shake the stars
        const jolt = Math.max(-120, Math.min(120, window.scrollY - seenScroll));
        seenScroll = window.scrollY;
        scroll += (window.scrollY - scroll) * Math.min(1, dt * 5);
        const depth = Math.min(1, scroll / height); // 0 on the hero, 1 once past it
        const travel = scroll / height;

        const wide = width > 900;
        const cx = width * (wide ? 0.68 - depth * 0.18 : 0.5) + lean.x * 40;
        const cy = height * (wide ? 0.48 : 0.17 + depth * 0.33) + lean.y * 30;
        const scale = Math.max(width * (wide ? 0.4 : 0.72), 300) * (1 + depth * 0.45);
        const turn = seconds * 0.045 + travel * 0.55 + lean.x * 0.5;
        const tilt = 1.08 - depth * 0.55 + lean.y * 0.45; // radians away from face-on
        const roll = -0.32 + depth * 0.22;
        const cosT = Math.cos(turn), sinT = Math.sin(turn);
        const cosP = Math.cos(tilt), sinP = Math.sin(tilt);
        const cosR = Math.cos(roll), sinR = Math.sin(roll);
        const dim = (1 - depth * 0.62) * (wide ? 1 : 0.8); // keeps text readable further down

        const reach = small ? 90 : 130;
        const damping = Math.exp(-2.4 * dt);

        for (let i = 0; i < TOTAL; i++) {
            const i2 = i * 2, i3 = i * 3;
            let x, y, s = size[i], a = alpha[i];

            if (i < GALAXY) {
                const hx = home[i3] * cosT - home[i3 + 1] * sinT;
                const hy = home[i3] * sinT + home[i3 + 1] * cosT;
                const vy = hy * cosP - home[i3 + 2] * sinP;
                const vz = hy * sinP + home[i3 + 2] * cosP;
                const near = 2.8 / (2.8 - vz); // perspective
                x = cx + (hx * cosR - vy * sinR) * scale * near;
                y = cy + (hx * sinR + vy * cosR) * scale * near;
                s *= near;
                a *= dim;
            } else {
                const z = home[i3 + 2];
                const span = height + 40;
                x = home[i3] * width - lean.x * 50 * z;
                y = (((home[i3 + 1] * span - scroll * z * 0.35) % span) + span) % span - 20 - lean.y * 40 * z;
                a *= 0.75 + 0.25 * Math.sin(phase[i] + seconds * (1 + z));
            }

            let dx = shift[i2], dy = shift[i2 + 1];
            let vx = speed[i2], vy = speed[i2 + 1];
            const give = 1 / weight[i];

            if (pointer.on) {
                const px = x + dx, py = y + dy;
                // Throw stars along the path of the stroke
                if (length2 > 0.5) {
                    let u = ((px - sx) * lineX + (py - sy) * lineY) / (lineX * lineX + lineY * lineY);
                    u = u < 0 ? 0 : u > 1 ? 1 : u;
                    const ex = px - sx - lineX * u, ey = py - sy - lineY * u;
                    const d2 = ex * ex + ey * ey;
                    if (d2 < reach * reach) {
                        const d = Math.sqrt(d2) || 1;
                        const w = (1 - d / reach) * (1 - d / reach) * give;
                        vx += (kx * 9 + (ex / d) * stroke * 4) * w;
                        vy += (ky * 9 + (ey / d) * stroke * 4) * w;
                    }
                }
                // Stars near the pointer shine brighter and part around it
                const ex = px - pointer.x, ey = py - pointer.y;
                const d2 = ex * ex + ey * ey;
                if (d2 < reach * reach) {
                    const d = Math.sqrt(d2) || 1;
                    const w = 1 - d / reach;
                    a = Math.min(1, a * (1 + w * 1.6));
                    s *= 1 + w * 0.7;
                    vx += (ex / d) * w * w * 520 * give * dt;
                    vy += (ey / d) * w * w * 520 * give * dt;
                }
            }
            if (burst) {
                const ex = x + dx - burst.x, ey = y + dy - burst.y;
                const d = Math.sqrt(ex * ex + ey * ey) || 1;
                if (d < 260) {
                    const w = (1 - d / 260) * 560 * give;
                    vx += (ex / d) * w;
                    vy += (ey / d) * w;
                }
            }
            if (jolt) {
                vy -= jolt * rand(0.6, 2.4) * give;
                vx += jolt * Math.sin(phase[i]) * 0.9 * give;
            }

            // A soft spring brings every star home
            vx = (vx - dx * 3.2 * dt) * damping;
            vy = (vy - dy * 3.2 * dt) * damping;
            dx += vx * dt;
            dy += vy * dt;
            shift[i2] = dx;
            shift[i2 + 1] = dy;
            speed[i2] = vx;
            speed[i2 + 1] = vy;

            const o = i * 7;
            out[o] = x + dx;
            out[o + 1] = y + dy;
            out[o + 2] = s;
            out[o + 3] = colour[i3];
            out[o + 4] = colour[i3 + 1];
            out[o + 5] = colour[i3 + 2];
            out[o + 6] = a;
        }
        burst = null;

        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.POINTS, 0, TOTAL);

        // The soft glow of the core follows the galaxy
        canvas.parentElement.style.setProperty('--core-x', `${cx}px`);
        canvas.parentElement.style.setProperty('--core-y', `${cy}px`);
        canvas.parentElement.style.setProperty('--core-glow', String(1 - depth * 0.7));
    }

    let last = 0, running = null;
    function loop(now) {
        frame(Math.min(0.033, (now - last) / 1000 || 0.016), now / 1000);
        last = now;
        running = requestAnimationFrame(loop);
    }

    // With reduced motion the galaxy is a still picture
    function start() {
        cancelAnimationFrame(running);
        pointer.on = false;
        if (reduceMotion.matches) {
            scroll = seenScroll = 0;
            const y = window.scrollY;
            frame(0, 0);
            seenScroll = y;
        } else {
            running = requestAnimationFrame(loop);
        }
    }

    build();
    resize();
    let timer;
    window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(() => { resize(); if (reduceMotion.matches) start(); }, 150);
    });
    reduceMotion.addEventListener('change', start);
    start();
})();
