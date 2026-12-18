/*
 * Cyber City Escape: a small runner game on a canvas. No libraries.
 * Jump (Space, Up arrow, W, or tap) to dodge barriers, stay low under drones, grab energy to push the robot back.
 */

const W = 800;
const H = 360;
const GROUND = 300;

interface Obstacle { kind: 'barrier' | 'drone'; x: number; w: number; h: number; y: number; hit: boolean }
interface Orb { x: number; y: number; taken: boolean }
interface Building { x: number; w: number; h: number; layer: number; seed: number }

export function setupGame(): void {
    const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
    const playButton = document.querySelector<HTMLButtonElement>('#game-play');
    const overlay = document.querySelector<HTMLElement>('#game-overlay');
    const overlayTitle = document.querySelector<HTMLElement>('#game-overlay-title');
    const overlayText = document.querySelector<HTMLElement>('#game-overlay-text');
    const scoreEl = document.querySelector<HTMLElement>('#game-score');
    const bestEl = document.querySelector<HTMLElement>('#game-best');
    if (!canvas || !playButton || !overlay || !overlayTitle || !overlayText) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = W;
    canvas.height = H;

    let best = 0;
    try {
        best = Number(window.localStorage.getItem('cce-best') ?? '0') || 0;
    } catch {
        best = 0;
    }
    if (bestEl) bestEl.textContent = String(best);

    // ----- state -----
    let running = false;
    let visible = true;
    let last = 0;
    let t = 0;
    let speed = 300;
    let score = 0;
    let scoreRaw = 0;
    let bonus = 0;
    let gap = 150; // distance between the robot and the runner
    let stumble = 0;
    let py = GROUND;
    let vy = 0;
    let obstacles: Obstacle[] = [];
    let orbs: Orb[] = [];
    let spawnIn = 1.2;
    let buildings: Building[] = [];

    const rand = (a: number, b: number): number => a + Math.random() * (b - a);
    const px = 170;

    const makeBuildings = (): void => {
        buildings = [];
        for (let layer = 0; layer < 2; layer++) {
            let x = 0;
            while (x < W + 200) {
                const w = rand(50, 100);
                buildings.push({ x, w, h: rand(80, layer ? 170 : 240), layer, seed: Math.random() });
                x += w + rand(4, 20);
            }
        }
    };

    const reset = (): void => {
        t = 0; speed = 300; score = 0; scoreRaw = 0; bonus = 0; gap = 150; stumble = 0; py = GROUND; vy = 0;
        obstacles = []; orbs = []; spawnIn = 1.2;
        makeBuildings();
    };

    const jump = (): void => {
        if (!running) return;
        if (py >= GROUND - 0.5) vy = -640;
    };

    const spawn = (): void => {
        const x = W + 40;
        if (Math.random() < 0.55) {
            const h = rand(34, 58);
            obstacles.push({ kind: 'barrier', x, w: rand(28, 44), h, y: GROUND - h, hit: false });
        } else {
            obstacles.push({ kind: 'drone', x, w: 46, h: 20, y: GROUND - 88, hit: false });
        }
        if (Math.random() < 0.8) {
            const count = 1 + Math.floor(Math.random() * 3);
            const base = x + rand(120, 200);
            const high = Math.random() < 0.5;
            for (let i = 0; i < count; i++) orbs.push({ x: base + i * 34, y: high ? GROUND - 130 : GROUND - 30, taken: false });
        }
    };

    const end = (): void => {
        running = false;
        if (score > best) {
            best = score;
            try { window.localStorage.setItem('cce-best', String(best)); } catch { /* storage is optional */ }
            if (bestEl) bestEl.textContent = String(best);
        }
        overlayTitle.textContent = 'The robots caught you';
        overlayText.textContent = `You scored ${score}. Best: ${best}.`;
        playButton.textContent = 'Play again';
        overlay.hidden = false;
        playButton.focus({ preventScroll: true });
    };

    // ----- update -----
    const update = (dt: number): void => {
        t += dt;
        speed = Math.min(300 + t * 7, 560);
        scoreRaw += dt * speed * 0.05;
        score = Math.floor(scoreRaw) + bonus;
        vy += 1800 * dt;
        py += vy * dt;
        if (py > GROUND) { py = GROUND; vy = 0; }
        if (stumble > 0) stumble -= dt;
        gap = Math.min(gap + 5 * dt, 200);

        spawnIn -= dt;
        if (spawnIn <= 0) {
            spawn();
            spawnIn = rand(0.9, 1.6) * (300 / speed) * 1.25;
        }
        for (const o of obstacles) o.x -= speed * dt;
        for (const o of orbs) o.x -= speed * dt;
        obstacles = obstacles.filter((o) => o.x + o.w > -20);
        orbs = orbs.filter((o) => o.x > -20 && !o.taken);
        for (const b of buildings) b.x -= speed * dt * (b.layer ? 0.5 : 0.25);
        for (const layer of [0, 1]) {
            const mine = buildings.filter((b) => b.layer === layer);
            const right = Math.max(...mine.map((b) => b.x + b.w));
            if (right < W + 100) buildings.push({ x: right + rand(4, 20), w: rand(50, 100), h: rand(80, layer ? 170 : 240), layer, seed: Math.random() });
        }
        buildings = buildings.filter((b) => b.x + b.w > -10);

        const body = { x: px - 12, y: py - 46, w: 24, h: 46 };
        for (const o of obstacles) {
            if (!o.hit && stumble <= 0 && body.x < o.x + o.w && body.x + body.w > o.x && body.y < o.y + o.h && body.y + body.h > o.y) {
                o.hit = true;
                stumble = 1;
                gap -= 55;
                speed *= 0.85;
            }
        }
        for (const o of orbs) {
            if (Math.abs(o.x - px) < 24 && Math.abs(o.y - (py - 24)) < 34) {
                o.taken = true;
                bonus += 25;
                gap = Math.min(gap + 14, 200);
            }
        }
        if (gap <= 28) end();
    };

    // ----- draw -----
    const draw = (): void => {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#1a0b3b');
        sky.addColorStop(0.6, '#5b1a73');
        sky.addColorStop(1, '#c2288a');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        for (const b of buildings) {
            ctx.fillStyle = b.layer ? '#1d0f3a' : '#2b1450';
            ctx.fillRect(b.x, GROUND - b.h, b.w, b.h);
            ctx.fillStyle = b.layer ? 'rgba(255, 214, 102, 0.55)' : 'rgba(120, 220, 255, 0.35)';
            for (let wy = GROUND - b.h + 10; wy < GROUND - 8; wy += 16) {
                for (let wx = b.x + 8; wx < b.x + b.w - 8; wx += 14) {
                    if (((Math.floor(wx) * 7 + Math.floor(wy) * 13) % 5 + b.seed * 3) % 3 < 1.4) ctx.fillRect(wx, wy, 5, 7);
                }
            }
        }

        // ground and neon line
        ctx.fillStyle = '#12082a';
        ctx.fillRect(0, GROUND, W, H - GROUND);
        ctx.fillStyle = '#ff3df2';
        ctx.fillRect(0, GROUND, W, 3);
        ctx.strokeStyle = 'rgba(56, 220, 255, 0.35)';
        ctx.lineWidth = 1;
        const off = (t * speed) % 40;
        for (let x = -off; x < W; x += 40) {
            ctx.beginPath();
            ctx.moveTo(x, GROUND + 3);
            ctx.lineTo(x - 30, H);
            ctx.stroke();
        }

        // orbs
        for (const o of orbs) {
            ctx.fillStyle = 'rgba(56, 240, 255, 0.25)';
            ctx.beginPath(); ctx.arc(o.x, o.y, 13, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#38f0ff';
            ctx.beginPath(); ctx.arc(o.x, o.y, 7, 0, Math.PI * 2); ctx.fill();
        }

        // obstacles
        for (const o of obstacles) {
            if (o.kind === 'barrier') {
                ctx.fillStyle = '#2a1148';
                ctx.fillRect(o.x, o.y, o.w, o.h);
                ctx.fillStyle = '#ffb02e';
                for (let sy = o.y + 4; sy < o.y + o.h - 4; sy += 12) ctx.fillRect(o.x, sy, o.w, 5);
                ctx.strokeStyle = '#ff3df2'; ctx.lineWidth = 2; ctx.strokeRect(o.x, o.y, o.w, o.h);
            } else {
                ctx.fillStyle = '#2a1148';
                ctx.fillRect(o.x, o.y, o.w, o.h);
                ctx.fillStyle = '#ff2d55';
                ctx.fillRect(o.x + 6, o.y + 7, o.w - 12, 6);
                ctx.fillStyle = 'rgba(255, 45, 85, 0.18)';
                ctx.fillRect(o.x + 10, o.y + o.h, o.w - 20, 50);
            }
        }

        // chasing robot
        const rx = px - gap;
        const bob = Math.sin(t * 14) * 2;
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(rx - 22, GROUND - 62 + bob, 44, 62);
        ctx.fillStyle = '#ff2d55';
        ctx.fillRect(rx + 2, GROUND - 52 + bob, 14, 8);
        ctx.fillStyle = '#3a3a5a';
        ctx.fillRect(rx - 28, GROUND - 40 + bob, 8, 26);

        // runner
        const blink = stumble > 0 && Math.floor(t * 20) % 2 === 0;
        if (!blink) {
            const step = py >= GROUND - 0.5 ? Math.sin(t * 20) * 6 : 0;
            ctx.fillStyle = '#0a0a14';
            ctx.fillRect(px - 10, py - 46, 20, 34);
            ctx.fillRect(px - 9 + step, py - 12, 7, 12);
            ctx.fillRect(px + 2 - step, py - 12, 7, 12);
            ctx.beginPath(); ctx.arc(px, py - 52, 11, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#38f0ff';
            ctx.fillRect(px - 10, py - 34, 20, 3);
            ctx.fillRect(px + 3, py - 55, 7, 4);
        }

        // gap meter
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fillRect(16, 16, 140, 8);
        ctx.fillStyle = gap < 70 ? '#ff2d55' : '#38f0ff';
        ctx.fillRect(16, 16, Math.max(0, (gap / 200) * 140), 8);
        ctx.fillStyle = '#fff';
        ctx.font = '600 16px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(String(score), W - 16, 28);
        ctx.textAlign = 'left';
    };

    // ----- loop -----
    const frame = (now: number): void => {
        if (running && visible && !document.hidden) {
            const dt = Math.min((now - last) / 1000, 0.05);
            update(dt);
        }
        last = now;
        if (scoreEl) scoreEl.textContent = String(score);
        draw();
        requestAnimationFrame(frame);
    };

    const start = (): void => {
        reset();
        running = true;
        overlay.hidden = true;
        canvas.focus({ preventScroll: true });
    };

    // ----- full screen (falls back to a fixed full-window layout where the browser has no Fullscreen API, e.g. iPhone) -----
    const frame_ = document.querySelector<HTMLElement>('.game-frame');
    const fullButton = document.querySelector<HTMLButtonElement>('#game-full');
    const playFull = document.querySelector<HTMLButtonElement>('#game-play-full');
    type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
    type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };
    const isFull = (): boolean => !!frame_ && (frame_.classList.contains('game-pseudo') || document.fullscreenElement === frame_ || (document as FsDoc).webkitFullscreenElement === frame_);
    const syncFull = (): void => {
        const on = isFull();
        fullButton?.setAttribute('aria-pressed', String(on));
        fullButton?.setAttribute('aria-label', on ? 'Exit full screen' : 'Play full screen');
        document.documentElement.classList.toggle('game-lock', on);
    };
    const enterFull = async (): Promise<void> => {
        if (!frame_) return;
        const el = frame_ as FsEl;
        try {
            if (el.requestFullscreen) await el.requestFullscreen();
            else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
            else frame_.classList.add('game-pseudo');
        } catch {
            frame_.classList.add('game-pseudo');
        }
        syncFull();
    };
    const exitFull = (): void => {
        if (!frame_) return;
        frame_.classList.remove('game-pseudo');
        if (document.fullscreenElement && document.exitFullscreen) void document.exitFullscreen();
        else if ((document as FsDoc).webkitFullscreenElement && (document as FsDoc).webkitExitFullscreen) (document as FsDoc).webkitExitFullscreen?.();
        syncFull();
    };
    fullButton?.addEventListener('click', () => { if (isFull()) exitFull(); else void enterFull(); });
    playFull?.addEventListener('click', () => { void enterFull().then(start); });
    document.addEventListener('fullscreenchange', syncFull);
    document.addEventListener('webkitfullscreenchange', syncFull);
    window.addEventListener('keydown', (e: KeyboardEvent) => { if (e.key === 'Escape' && frame_?.classList.contains('game-pseudo')) exitFull(); });

    playButton.addEventListener('click', start);
    canvas.addEventListener('pointerdown', (e: PointerEvent) => {
        if (running) { e.preventDefault(); jump(); }
    });
    window.addEventListener('keydown', (e: KeyboardEvent) => {
        if (!running || !visible) return;
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
            e.preventDefault();
            jump();
        }
    });
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => { visible = entries.some((e) => e.isIntersecting); }, { threshold: 0.2 }).observe(canvas);
    }

    reset();
    requestAnimationFrame(frame);
}
