// Animated galaxy behind the hero. All artwork is generated here, no image files.
(function () {
    const canvas = document.getElementById('galaxy');
    if (!canvas) return;
    const hero = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const tag = hero.querySelector('.here-tag');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let width = 0, height = 0, radius = 0;
    let disk = null, figure = null, stars = [];
    let centerX = 0, centerY = 0, squash = 0.46;
    let frame = null, visible = true;
    const pointer = { x: 0, y: 0 };
    const drift = { x: 0, y: 0 };

    const rand = (min, max) => min + Math.random() * (max - min);
    // Bell-shaped noise in roughly [-1, 1]
    const noise = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

    function glow(g, x, y, r, color) {
        const fill = g.createRadialGradient(x, y, 0, x, y, r);
        fill.addColorStop(0, color);
        fill.addColorStop(1, 'rgba(0, 0, 0, 0)');
        g.fillStyle = fill;
        g.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // The spiral is painted once, then only rotated on each frame.
    function paintDisk(size) {
        const layer = document.createElement('canvas');
        layer.width = layer.height = size;
        const g = layer.getContext('2d');
        const c = size / 2;
        const arms = 4;
        g.globalCompositeOperation = 'lighter';

        // Point on a spiral arm; t runs from the core (0) to the rim (1)
        const armPoint = (arm, t, spread) => {
            const angle = (arm / arms) * Math.PI * 2 + t * 4.6;
            const r = t * c * 0.92;
            return [
                c + Math.cos(angle) * r + noise() * spread,
                c + Math.sin(angle) * r + noise() * spread
            ];
        };

        // Faint haze that gives the arms their shape
        for (let i = 0; i < 360; i++) {
            const t = rand(0.08, 0.95);
            const [x, y] = armPoint(i % arms, t, c * 0.06);
            const color = Math.random() < 0.75 ? '130, 150, 255' : '255, 170, 120';
            glow(g, x, y, rand(0.03, 0.08) * c, `rgba(${color}, ${0.09 * (1 - t * 0.5)})`);
        }

        function dot(x, y, s, color, alpha) {
            g.fillStyle = `rgba(${color}, ${alpha})`;
            g.beginPath();
            g.arc(x, y, s / 2, 0, Math.PI * 2);
            g.fill();
        }
        const tint = () => {
            const pick = Math.random();
            return pick < 0.5 ? '170, 205, 255' : pick < 0.8 ? '255, 255, 255' : '255, 185, 125';
        };

        // Scattered stars along the arms
        const count = Math.min(20000, Math.floor(size * 11));
        for (let i = 0; i < count; i++) {
            const t = Math.pow(Math.random(), 1.1);
            const [x, y] = armPoint(i % arms, t, c * (0.03 + t * 0.09));
            dot(x, y, rand(1, 2.6), tint(), rand(0.5, 1) * (1 - t * 0.4));
        }

        // Star clusters: the bright knots that make the arms sparkle
        for (let i = 0; i < 140; i++) {
            const t = rand(0.15, 0.95);
            const [x, y] = armPoint(i % arms, t, c * 0.025);
            const spread = rand(0.012, 0.032) * c;
            glow(g, x, y, spread * 2, 'rgba(150, 195, 255, 0.22)');
            for (let j = 0; j < 45; j++) {
                dot(x + noise() * spread, y + noise() * spread, rand(1, 3.4), tint(), rand(0.6, 1));
            }
        }

        // Warm core
        glow(g, c, c, c * 0.4, 'rgba(255, 170, 110, 0.4)');
        glow(g, c, c, c * 0.2, 'rgba(255, 215, 175, 0.75)');
        glow(g, c, c, c * 0.08, 'rgba(255, 245, 230, 0.9)');
        return layer;
    }

    // A person made of stars, standing in the core
    function paintFigure(size, ratio) {
        const mask = document.createElement('canvas');
        const w = mask.width = Math.round(size * ratio);
        const h = mask.height = Math.round(size * ratio);
        const m = mask.getContext('2d', { willReadFrequently: true });
        m.scale(w / 100, h / 100);

        // A limb is a chain of circles that tapers from one joint to the next
        const limb = (x1, y1, r1, x2, y2, r2) => {
            for (let i = 0; i <= 30; i++) {
                const k = i / 30;
                m.beginPath();
                m.arc(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, r1 + (r2 - r1) * k, 0, Math.PI * 2);
                m.fill();
            }
        };
        limb(50, 10, 5.2, 50, 12, 5.2);   // head
        limb(50, 17, 2.2, 50, 24, 2.6);   // neck
        limb(50, 27, 8, 50, 40, 5);       // chest
        limb(50, 40, 5, 50, 52, 6.2);     // hips
        for (const side of [-1, 1]) {
            const x = (dx) => 50 + side * dx;
            limb(x(7), 26, 3.6, x(21), 28, 2.4);    // upper arm
            limb(x(21), 28, 2.4, x(35), 23, 1.3);   // forearm
            limb(x(35), 23, 1.3, x(39), 21, 1.6);   // hand
            limb(x(4), 53, 4.4, x(8), 74, 2.6);     // thigh
            limb(x(8), 74, 2.6, x(11), 94, 1.4);    // shin
            limb(x(11), 95, 1.6, x(14), 96, 1.2);   // foot
        }

        const data = m.getImageData(0, 0, w, h).data;
        const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 128;

        const layer = document.createElement('canvas');
        layer.width = w;
        layer.height = h;
        const g = layer.getContext('2d');
        const points = [];
        const unit = size / 300;
        for (let i = 0; i < 90000 && points.length < 5200; i++) {
            const x = Math.floor(Math.random() * w);
            const y = Math.floor(Math.random() * h);
            if (!inside(x, y)) continue;
            const edge = Math.round(3 * ratio);
            const rim = !inside(x - edge, y) || !inside(x + edge, y) || !inside(x, y - edge) || !inside(x, y + edge);
            points.push({ x: x / ratio, y: y / ratio });
            g.fillStyle = rim ? '#ffffff' : `rgba(${Math.random() < 0.3 ? '255, 215, 185' : '185, 215, 255'}, ${rand(0.45, 0.95)})`;
            g.beginPath();
            g.arc(x, y, (rim ? rand(0.8, 1.4) : rand(0.5, 1.1)) * unit * ratio, 0, Math.PI * 2);
            g.fill();
        }

        // Soft halo around the whole body
        const halo = document.createElement('canvas');
        halo.width = w;
        halo.height = h;
        const out = halo.getContext('2d');
        out.shadowColor = 'rgba(190, 215, 255, 0.95)';
        out.shadowBlur = 16 * ratio;
        out.drawImage(layer, 0, 0);
        out.shadowBlur = 0;
        out.drawImage(layer, 0, 0);
        return { image: halo, size, points };
    }

    function resize() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = hero.clientWidth;
        height = hero.clientHeight;
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

        // The galaxy and figure fill the space left under the hero text
        const content = hero.querySelector('.hero-content');
        const textBottom = content.getBoundingClientRect().bottom - hero.getBoundingClientRect().top;
        const stage = Math.max(height - textBottom, 280);
        const figureSize = Math.min(stage * 0.94, width * 0.9, 480);
        centerX = width / 2;
        centerY = textBottom + stage * 0.47;
        radius = Math.max(width * 0.6, 290);
        squash = Math.min(0.5, stage / radius * 0.75);
        disk = paintDisk(Math.round(Math.min(radius * 2, 1800)));
        figure = paintFigure(figureSize, ratio);

        stars = Array.from({ length: Math.floor((width * height) / 3500) }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            size: rand(0.4, 1.7),
            depth: rand(0.2, 1),
            phase: rand(0, Math.PI * 2),
            speed: rand(0.5, 2)
        }));
        draw(0);
    }

    function draw(time) {
        const seconds = time / 1000;
        drift.x += (pointer.x - drift.x) * 0.04;
        drift.y += (pointer.y - drift.y) * 0.04;
        ctx.clearRect(0, 0, width, height);

        for (const star of stars) {
            ctx.globalAlpha = 0.35 + 0.35 * Math.sin(star.phase + seconds * star.speed) + 0.3 * star.depth;
            ctx.fillStyle = '#fff';
            ctx.fillRect(star.x + drift.x * 18 * star.depth, star.y + drift.y * 18 * star.depth, star.size, star.size);
        }
        ctx.globalAlpha = 1;

        const gx = centerX + drift.x * 30;
        const gy = centerY + drift.y * 20;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(-0.1);
        ctx.scale(1, squash); // tilt the disk away from the viewer
        ctx.rotate(seconds * 0.035);
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(disk, -radius, -radius, radius * 2, radius * 2);
        ctx.restore();

        const left = gx - figure.size / 2;
        const top = gy - figure.size / 2 + Math.sin(seconds * 0.8) * 4;
        ctx.drawImage(figure.image, left, top, figure.size, figure.size);
        ctx.fillStyle = '#fff';
        for (let i = 0; i < 40; i++) {
            const point = figure.points[(i * 131 + Math.floor(seconds * 6) * 47) % figure.points.length];
            ctx.globalAlpha = rand(0.4, 1);
            ctx.fillRect(left + point.x - 1, top + point.y - 1, 2.2, 2.2);
        }
        ctx.globalAlpha = 1;

        // Location tag riding beside the figure
        if (tag) {
            const x = Math.min(gx + figure.size * 0.36, width - tag.offsetWidth - 10);
            tag.style.transform = `translate(${x}px, ${gy + figure.size * 0.04}px)`;
        }
    }

    function loop(time) {
        draw(time);
        frame = requestAnimationFrame(loop);
    }

    // Animate only while the hero is on screen and motion is welcome
    function update() {
        const shouldRun = visible && !reduceMotion.matches;
        if (shouldRun && !frame) {
            frame = requestAnimationFrame(loop);
        } else if (!shouldRun && frame) {
            cancelAnimationFrame(frame);
            frame = null;
        }
    }

    hero.addEventListener('pointermove', (e) => {
        pointer.x = e.clientX / width - 0.5;
        pointer.y = e.clientY / height - 0.5;
    });

    let resizeTimer;
    new ResizeObserver(() => {
        clearTimeout(resizeTimer);
        // Skip height-only jitter from mobile browser toolbars
        if (disk && hero.clientWidth === width && Math.abs(hero.clientHeight - height) < 120) return;
        resizeTimer = setTimeout(resize, 150);
    }).observe(hero);

    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
    }).observe(hero);

    reduceMotion.addEventListener('change', update);
    resize();
    update();
})();
