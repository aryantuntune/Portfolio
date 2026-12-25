// Animated galaxy behind the hero. All artwork is generated here, no image files.
(function () {
    const canvas = document.getElementById('galaxy');
    if (!canvas) return;
    const hero = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let width = 0, height = 0, radius = 0;
    let disk = null, stars = [];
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

        // Nebula clouds
        const clouds = ['120, 90, 255', '60, 130, 255', '200, 80, 190', '234, 170, 0'];
        for (let i = 0; i < 420; i++) {
            const t = rand(0.08, 0.95);
            const [x, y] = armPoint(i % arms, t, c * 0.09);
            const color = clouds[Math.floor(Math.random() * clouds.length)];
            glow(g, x, y, rand(0.03, 0.09) * c, `rgba(${color}, ${0.17 * (1 - t * 0.5)})`);
        }

        // Stars along the arms
        const count = Math.min(14000, Math.floor(size * 9));
        for (let i = 0; i < count; i++) {
            const t = Math.pow(Math.random(), 1.25);
            const [x, y] = armPoint(i % arms, t, c * (0.03 + t * 0.11));
            const color = t < 0.25 ? '255, 226, 170' : Math.random() < 0.7 ? '190, 205, 255' : '255, 255, 255';
            const s = Math.random() < 0.985 ? rand(0.8, 1.9) : rand(2.2, 3.4);
            g.fillStyle = `rgba(${color}, ${rand(0.55, 1) * (1 - t * 0.45)})`;
            g.fillRect(x, y, s, s);
        }

        // Bright core
        glow(g, c, c, c * 0.42, 'rgba(234, 170, 0, 0.35)');
        glow(g, c, c, c * 0.2, 'rgba(255, 214, 140, 0.75)');
        glow(g, c, c, c * 0.07, 'rgba(255, 250, 235, 0.95)');
        return layer;
    }

    function resize() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = hero.clientWidth;
        height = hero.clientHeight;
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

        radius = Math.max(width, height) * 0.55;
        disk = paintDisk(Math.round(Math.min(radius * 2, 1600)));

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

        const wide = width > 992;
        ctx.save();
        ctx.translate(width * (wide ? 0.66 : 0.6) + drift.x * 30, height * (wide ? 0.22 : 0.4) + drift.y * 30);
        ctx.rotate(-0.38);
        ctx.scale(1, 0.48); // tilt the disk away from the viewer
        ctx.rotate(seconds * 0.035);
        ctx.drawImage(disk, -radius, -radius, radius * 2, radius * 2);
        ctx.restore();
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
