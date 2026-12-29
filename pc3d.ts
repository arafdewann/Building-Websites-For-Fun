/*
 * The gaming desk on the page, built from simple shapes with three.js. No model file is downloaded.
 * Drag to look around. The lights, fans, keyboard and screen are all animated.
 */
import {
  BoxGeometry, BufferGeometry, CanvasTexture, Float32BufferAttribute, Points, PointsMaterial, Raycaster, CapsuleGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh,
  AdditiveBlending, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2,
  type Material,
} from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { Stage } from './storm/stage.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const std = (color: string, roughness = 0.6, metalness = 0.2) => new MeshStandardMaterial({ color, roughness, metalness });
const clamp = (n: number, low: number, high: number) => Math.min(Math.max(n, low), high);

function box(w: number, h: number, d: number, material: Material, x = 0, y = 0, z = 0): Mesh {
    const mesh = new Mesh(new BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    return mesh;
}

function picture(width: number, height: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void): CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d')!, width, height);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
}

/* ---------- the pictures (all drawn here, nothing downloaded) ---------- */
const drawWallpaper = (c: CanvasRenderingContext2D, w: number, h: number): void => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#120a4a');
    sky.addColorStop(0.6, '#2a0f6e');
    sky.addColorStop(1, '#7a1fa8');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(20, 10, 70, 0.85)';
    for (let i = 0; i < 16; i += 1) {
        const x = (i / 16) * w;
        const top = 120 + ((i * 53) % 120);
        c.beginPath();
        c.moveTo(x, h * 0.62);
        c.lineTo(x + 30, top);
        c.lineTo(x + 66, h * 0.62);
        c.fill();
    }
    const floor = c.createLinearGradient(0, h * 0.62, 0, h);
    floor.addColorStop(0, '#ff35d6');
    floor.addColorStop(1, '#1b0a55');
    c.fillStyle = floor;
    c.fillRect(0, h * 0.62, w, h * 0.38);
    // Desktop icons on the left and a task bar at the bottom.
    ['#4aa3ff', '#ff8a3d', '#37c26b', '#5865f2', '#9aa4b2', '#ffd23d'].forEach((color, i) => {
        c.fillStyle = color;
        c.beginPath();
        c.rect(24, 24 + i * 78, 42, 42);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.6)';
        c.fillRect(22, 72 + i * 78, 46, 4);
    });
    c.fillStyle = 'rgba(10, 8, 40, 0.88)';
    c.fillRect(0, h - 34, w, 34);
    ['#4aa3ff', '#ffffff', '#ff8a3d', '#37c26b', '#ffd23d', '#ff4d6d'].forEach((color, i) => {
        c.fillStyle = color;
        c.beginPath();
        c.rect(w / 2 - 110 + i * 38, h - 27, 20, 20);
        c.fill();
    });
};

const signTexture = () => picture(512, 512, (c, w, h) => {
    c.fillStyle = 'rgba(10, 30, 110, 0.55)';
    c.fillRect(0, 0, w, h);
    c.font = '700 150px "Arial Black", Impact, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#c9f6ff';
    c.shadowColor = '#00d4ff';
    c.shadowBlur = 28;
    c.fillText('GAME', w / 2, 220);
    c.fillText('ON', w / 2, 390);
});

const torontoPoster = () => picture(400, 560, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1a1055');
    sky.addColorStop(0.65, '#8a2f8e');
    sky.addColorStop(1, '#ff8f5a');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#0a0720';
    for (let i = 0; i < 14; i += 1) {
        const bw = 22 + ((i * 17) % 20);
        const bh = 70 + ((i * 47) % 110);
        c.fillRect(20 + i * 27, 400 - bh, bw, bh + 20);
    }
    c.fillRect(190, 120, 8, 285);
    c.beginPath();
    c.ellipse(194, 210, 18, 9, 0, 0, Math.PI * 2);
    c.fill();
    c.fillRect(193, 70, 2, 60);
    c.fillRect(0, 400, w, 20);
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.font = '700 44px "Arial", sans-serif';
    c.textAlign = 'center';
    c.fillText('TORONTO', w / 2, 495);
});

const hoodPoster = () => picture(360, 560, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1b1a6e');
    sky.addColorStop(1, '#8a2bd6');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#0c0820';
    c.beginPath();
    c.moveTo(60, h);
    c.quadraticCurveTo(70, 260, w / 2, 170);
    c.quadraticCurveTo(w - 70, 260, w - 60, h);
    c.fill();
    c.beginPath();
    c.ellipse(w / 2, 200, 62, 82, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#3a1f7a';
    c.beginPath();
    c.ellipse(w / 2, 214, 34, 46, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(160,110,255,0.8)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(w / 2 - 70, 190);
    c.quadraticCurveTo(w / 2, 90, w / 2 + 70, 190);
    c.stroke();
});

const woodTexture = () => picture(1024, 256, (c, w, h) => {
    c.fillStyle = '#a97650';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i += 1) {
        c.strokeStyle = i % 3 ? 'rgba(90,50,25,0.12)' : 'rgba(255,220,170,0.1)';
        c.lineWidth = 1 + (i % 3);
        const y = (i * 37) % h;
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(w * 0.3, y + ((i * 7) % 9) - 4, w * 0.6, y - ((i * 5) % 9) + 4, w, y + ((i * 3) % 7) - 3);
        c.stroke();
    }
});

const gpuLabel = () => picture(512, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.font = '700 40px "Arial", sans-serif';
    c.fillStyle = '#e8fff4';
    c.shadowColor = '#3dffb0';
    c.shadowBlur = 12;
    c.textAlign = 'left';
    c.fillText('A K   G P U', 14, 46);
});

export function setupPC(): void {
    const holder = document.getElementById('pc-model');
    if (!holder) return;
    let started = false;
    const start = (): void => {
        if (started) return;
        started = true;
        try {
            build(holder);
        } catch {
            const note = document.getElementById('model-status');
            if (note) note.textContent = 'The 3D view needs WebGL, which this browser has turned off.';
        }
    };
    if (!('IntersectionObserver' in window)) return start();
    const watcher = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watcher.disconnect();
        start();
    }, { rootMargin: '500px 0px' });
    watcher.observe(holder);
}

function build(holder: HTMLElement): void {
    const room = new Group();
    // Everything that changes colour: [material, hue offset].
    const lit: Array<{ material: any; offset: number }> = [];
    const glow = (offset: number, basic = false): any => {
        const material = basic
            ? new MeshBasicMaterial({ color: '#00aaff', toneMapped: false })
            : new MeshStandardMaterial({ color: '#0a0a10', emissive: '#00aaff', emissiveIntensity: 2.4, roughness: 0.4 });
        lit.push({ material, offset });
        return material;
    };
    const fans: Group[] = [];
    const kick: Array<{ ring: any; base: number }> = [];
    const keys: Array<{ cap: any; mat: any; offset: number; press: number; y: number }> = [];
    const popIn: Array<{ obj: any; target: number; delay: number }> = [];
    const pop = (obj: any, delay: number): void => {
        popIn.push({ obj, target: obj.scale.x, delay });
    };
    const makeFan = (radius: number, offset: number): Group => {
        const fan = new Group();
        fan.add(new Mesh(new TorusGeometry(radius, radius * 0.07, 8, 40), glow(offset)));
        fan.add(new Mesh(new TorusGeometry(radius * 0.62, radius * 0.05, 8, 32), glow(offset + 0.12)));
        fan.add(new Mesh(new CylinderGeometry(radius * 0.22, radius * 0.22, 0.04, 20).rotateX(Math.PI / 2), std('#101218', 0.4, 0.6)));
        for (let i = 0; i < 9; i += 1) {
            const blade = box(radius * 0.55, radius * 0.17, 0.014, std('#161922'));
            const angle = (i / 9) * Math.PI * 2;
            blade.position.set(Math.cos(angle) * radius * 0.45, Math.sin(angle) * radius * 0.45, 0);
            blade.rotation.z = angle + 0.45;
            fan.add(blade);
        }
        fans.push(fan);
        return fan;
    };
    const black = std('#0c0d12', 0.45, 0.5);
    const mid = std('#171922', 0.5, 0.5);

    /* ---------- wall, desk, shelf ---------- */
    const wall = new Mesh(new PlaneGeometry(44, 20), std('#0a0d38', 0.95, 0));
    wall.position.set(0, 3, -1.95);
    room.add(wall);
    const desk = box(12.6, 0.34, 3.8, new MeshStandardMaterial({ map: woodTexture(), roughness: 0.3, metalness: 0.05 }), 0, -0.17, 0.05);
    room.add(desk, box(12.4, 0.05, 0.05, glow(0.62, true), 0, -0.4, 1.95));
    const shelf = box(6, 0.13, 1, black, -2.1, 3.7, -1.45);
    room.add(shelf, box(6, 0.035, 0.04, glow(0.62, true), -2.1, 3.6, -0.97));

    /* ---------- monitor ---------- */
    const monitor = new Group();
    monitor.position.set(-1.1, 0, -0.35);
    monitor.add(box(1.9, 0.05, 0.7, black, 0, 0.03, 0.12), box(0.3, 1.05, 0.12, mid, 0, 0.58, -0.05));
    monitor.add(box(4.5, 2.6, 0.12, black, 0, 2.15, 0));
    const base = document.createElement('canvas');
    base.width = 1024;
    base.height = 576;
    drawWallpaper(base.getContext('2d')!, 1024, 576);
    const live = document.createElement('canvas');
    live.width = 1024;
    live.height = 576;
    const lc = live.getContext('2d')!;
    const screenTexture = new CanvasTexture(live);
    screenTexture.colorSpace = SRGBColorSpace;
    const TAU = Math.PI * 2;
    /** The wallpaper comes alive: twinkling stars, a pulsing ring with orbiting lights, a level meter and a scan line. */
    const drawScreen = (t: number, beat: number, boost: number, hueShift: number): void => {
        lc.drawImage(base, 0, 0);
        for (let i = 0; i < 44; i += 1) {
            lc.fillStyle = `rgba(255,255,255,${0.8 * (0.3 + 0.7 * Math.abs(Math.sin(t * 1.5 + i)))})`;
            lc.fillRect((i * 137.5) % 1024, (i * 71) % 300, 2, 2);
        }
        lc.save();
        lc.translate(512, 265);
        lc.shadowColor = `hsl(${(310 + hueShift * 360) % 360},100%,60%)`;
        lc.shadowBlur = 26 + beat * 34;
        lc.strokeStyle = 'rgba(255,255,255,0.95)';
        lc.lineWidth = 10 + beat * 4;
        lc.beginPath();
        lc.arc(0, 0, 115 + beat * 6 + boost * 12, 0, TAU);
        lc.stroke();
        lc.rotate(t * 0.6);
        lc.setLineDash([22, 16]);
        lc.strokeStyle = `hsl(${(t * 40 + hueShift * 360) % 360},100%,65%)`;
        lc.lineWidth = 4;
        lc.beginPath();
        lc.arc(0, 0, 146, 0, TAU);
        lc.stroke();
        lc.setLineDash([]);
        lc.rotate(-t * 0.6);
        for (let k = 0; k < 3; k += 1) {
            const angle = t * (1.2 + k * 0.4) + k * 2.1;
            lc.fillStyle = `hsl(${(k * 80 + t * 50 + hueShift * 360) % 360},100%,70%)`;
            lc.beginPath();
            lc.arc(Math.cos(angle) * (172 + k * 14), Math.sin(angle) * (172 + k * 14) * 0.9, 6, 0, TAU);
            lc.fill();
        }
        lc.restore();
        for (let i = 0; i < 30; i += 1) {
            const height = 8 + (Math.sin(t * 3 + i * 0.7) * 0.5 + 0.5) * 52 * (0.35 + beat * 0.55 + boost * 0.4);
            lc.fillStyle = `hsl(${(i * 8 + t * 60 + hueShift * 360) % 360},100%,60%)`;
            lc.fillRect(282 + i * 15, 530 - height, 9, height);
        }
        lc.fillStyle = 'rgba(255,255,255,0.05)';
        lc.fillRect(0, (t * 120) % 576, 1024, 6);
        screenTexture.needsUpdate = true;
    };
    drawScreen(0, 0, 0, 0);
    const screen = new Mesh(new PlaneGeometry(4.3, 2.42), new MeshBasicMaterial({ map: screenTexture, toneMapped: false }));
    screen.position.set(0, 2.15, 0.07);
    const ringGlow = new Mesh(new TorusGeometry(0.483, 0.02, 10, 64), new MeshBasicMaterial({ color: '#ff5ae6', toneMapped: false, transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false }));
    ringGlow.position.set(0, 2.25, 0.09);
    monitor.add(screen, ringGlow);
    room.add(monitor);
    pop(monitor, 0.1);

    /* ---------- keyboard, mouse pad, mouse ---------- */
    const mat = box(5.6, 0.03, 1.9, std('#0d0e16', 0.9, 0), -0.9, 0.015, 1.2);
    room.add(mat);
    for (const [w, d, x, z] of [[5.6, 0.04, 0, 0.95], [5.6, 0.04, 0, -0.95], [0.04, 1.9, 2.8, 0], [0.04, 1.9, -2.8, 0]] as const) {
        room.add(box(w, 0.035, d, glow(0.1 + (x + z) * 0.05, true), -0.9 + x, 0.04, 1.2 + z));
    }
    const board = new Group();
    board.position.set(-1.15, 0.06, 1.3);
    board.rotation.x = -0.06;
    board.add(box(3.3, 0.1, 1.15, black, 0, 0.05, 0));
    for (let row = 0; row < 5; row += 1) {
        for (let col = 0; col < 15; col += 1) {
            if (row === 4 && col > 3 && col < 11) continue; // space bar goes here
            const cap = new Group();
            cap.position.set(-1.5 + col * 0.215, 0.13, -0.42 + row * 0.2);
            cap.add(box(0.17, 0.07, 0.17, std('#14161d', 0.5, 0.2)));
            const mat = new MeshBasicMaterial({ color: '#00aaff', toneMapped: false });
            const legend = new Mesh(new PlaneGeometry(0.11, 0.11).rotateX(-Math.PI / 2), mat);
            legend.position.y = 0.038;
            cap.add(legend);
            board.add(cap);
            keys.push({ cap, mat, offset: col * 0.045 + row * 0.02, press: 0, y: cap.position.y });
        }
    }
    board.add(box(1.5, 0.07, 0.17, std('#14161d', 0.5, 0.2), -0.45 + 0.2, 0.13, 0.38));
    board.add(box(1.3, 0.012, 0.05, glow(0.5, true), -0.25, 0.167, 0.38));
    room.add(board);
    pop(board, 0.25);
    const mouse = new Mesh(new SphereGeometry(0.3, 18, 12), std('#101219', 0.35, 0.4));
    mouse.scale.set(0.7, 0.4, 1.15);
    mouse.position.set(2.0, 0.13, 1.3);
    const mouseLine = box(0.04, 0.012, 0.4, glow(0.8, true), 2.0, 0.265, 1.3);
    room.add(mouse, mouseLine);

    /* ---------- speakers with light rings ---------- */
    const speaker = (x: number, z: number, offset: number): void => {
        const unit = new Group();
        unit.position.set(x, 0, z);
        unit.add(box(1, 1.5, 0.9, black, 0, 0.75, 0));
        for (const [y, radius] of [[1.0, 0.28], [0.4, 0.17]] as const) {
            const ring = new Mesh(new TorusGeometry(radius, radius * 0.18, 10, 40), glow(offset + y * 0.2, true));
            ring.position.set(0, y, 0.46);
            unit.add(ring);
            kick.push({ ring, base: 1 });
            const cone = new Mesh(new CylinderGeometry(radius * 0.78, radius * 0.5, 0.05, 24).rotateX(Math.PI / 2), std('#090a0e', 0.7, 0.2));
            cone.position.set(0, y, 0.45);
            unit.add(cone);
        }
        room.add(unit);
        pop(unit, 0.4 + offset);
    };
    speaker(-3.95, 0.25, 0.3);
    speaker(1.3, -0.05, 0.55);

    /* ---------- the PC ---------- */
    const tower = new Group();
    const W = 1.95;
    const H = 2.9;
    const D = 2.6;
    tower.add(box(W, 0.08, D, black, 0, -H / 2, 0), box(W, 0.08, D, black, 0, H / 2, 0), box(W, H, 0.08, black, 0, 0, -D / 2));
    tower.add(box(0.06, H, D, mid, W / 2, 0, 0), box(W, H, 0.1, mid, 0, 0, D / 2));
    for (const [y, offset] of [[0.65, 0.2], [-0.25, 0.35]] as const) {
        const fan = makeFan(0.42, offset);
        fan.position.set(0, y, D / 2 + 0.07);
        tower.add(fan);
    }
    const badge = new Mesh(new CylinderGeometry(0.24, 0.24, 0.05, 6).rotateX(Math.PI / 2), glow(0.45));
    badge.position.set(0, -1.05, D / 2 + 0.06);
    tower.add(badge);
    const glass = new MeshPhysicalMaterial({ color: '#9fb4ff', transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0, depthWrite: false });
    tower.add(box(0.03, H - 0.05, D - 0.05, glass, -W / 2, 0, 0));
    tower.add(box(0.05, H - 0.35, D - 0.4, std('#11131c', 0.7, 0.2), W / 2 - 0.08, 0.1, 0));
    // Inside: a water-cooling pump, a side fan, memory sticks and a graphics card.
    const pump = new Mesh(new CylinderGeometry(0.22, 0.22, 0.14, 28).rotateZ(Math.PI / 2), std('#20232c', 0.35, 0.8));
    pump.position.set(0.72, 0.55, -0.15);
    const pumpRing = new Mesh(new TorusGeometry(0.2, 0.025, 8, 32).rotateY(Math.PI / 2), glow(0.3));
    pumpRing.position.set(0.64, 0.55, -0.15);
    const sideFan = makeFan(0.4, 0.1);
    sideFan.rotation.y = -Math.PI / 2;
    sideFan.position.set(0.7, 0.45, 0.85);
    tower.add(pump, pumpRing, sideFan);
    for (let i = 0; i < 4; i += 1) {
        tower.add(box(0.06, 0.8, 0.035, std('#14161d'), 0.76, 0.7, -0.85 + i * 0.09));
        tower.add(box(0.07, 0.05, 0.04, glow(0.2 + i * 0.08), 0.76, 1.12, -0.85 + i * 0.09));
    }
    tower.add(box(0.5, 0.3, 1.95, std('#15171f', 0.35, 0.7), 0.45, -0.4, 0));
    const chase: any[] = [];
    for (let i = 0; i < 18; i += 1) {
        const bulb = new MeshBasicMaterial({ color: '#00aaff', toneMapped: false });
        chase.push(bulb);
        tower.add(box(0.52, 0.02, 0.09, bulb, 0.45, -0.24, -0.85 + i * 0.1));
    }
    const label = new Mesh(new PlaneGeometry(1.5, 0.19), new MeshBasicMaterial({ map: gpuLabel(), transparent: true, toneMapped: false }));
    label.rotation.y = -Math.PI / 2;
    label.position.set(0.19, -0.4, 0);
    tower.add(label);
    tower.add(box(W - 0.3, 0.55, D - 0.4, black, 0, -1.1, 0), box(W - 0.5, 0.025, D - 0.6, glow(0.45), 0, -0.82, 0));
    // The top radiator with two fans, and the two antennas on the back.
    tower.add(box(0.5, 0.1, 1.95, std('#1d2028', 0.5, 0.6), 0.5, 1.3, 0));
    for (const z of [-0.5, 0.5]) {
        const fan = makeFan(0.4, 0.3 + z * 0.1);
        fan.rotation.x = Math.PI / 2;
        fan.position.set(0.5, 1.22, z);
        tower.add(fan);
    }
    for (const side of [-1, 1]) {
        const antenna = new Mesh(new CylinderGeometry(0.025, 0.03, 1.2, 8), black);
        antenna.position.set(0.55 + side * 0.2, H / 2 + 0.55, -D / 2 + 0.1);
        antenna.rotation.z = side * 0.1;
        tower.add(antenna);
    }
    tower.position.set(3.35, H / 2 + 0.03, -0.1);
    tower.rotation.y = 0.5;
    room.add(tower);
    pop(tower, 0.3);

    /* ---------- things on the shelf and wall ---------- */
    const signPlate = new Mesh(new PlaneGeometry(1.2, 1.2), new MeshBasicMaterial({ map: signTexture(), transparent: true, toneMapped: false }));
    signPlate.position.set(-0.05, 4.4, -1.35);
    pop(signPlate, 0.9);
    room.add(signPlate, box(1.3, 0.1, 0.4, black, -0.05, 3.81, -1.35), box(0.03, 1.2, 0.03, glow(0.52, true), -0.67, 4.4, -1.35));
    const frame = (texture: CanvasTexture, x: number, y: number, w: number, h: number, tilt = 0): void => {
        const group = new Group();
        group.position.set(x, y, -1.9);
        group.rotation.z = tilt;
        group.add(box(w + 0.14, h + 0.14, 0.06, black), new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: texture, toneMapped: false })));
        group.children[1]!.position.z = 0.04;
        room.add(group);
        pop(group, 1.2 + x * 0.05);
    };
    frame(torontoPoster(), 3.1, 4.05, 1.45, 2.05);
    frame(hoodPoster(), 4.95, 3.8, 1.25, 1.95);

    const astronaut = new Group();
    astronaut.position.set(-4.3, 3.76, -1.35);
    astronaut.add(new Mesh(new CapsuleGeometry(0.2, 0.3, 4, 10), std('#eef0f5', 0.5, 0)), new Mesh(new SphereGeometry(0.21, 16, 12), std('#f4f5fa', 0.4, 0)));
    astronaut.children[0]!.position.y = 0.4;
    astronaut.children[1]!.position.y = 0.82;
    const visor = new Mesh(new SphereGeometry(0.14, 14, 10), std('#10142e', 0.15, 0.9));
    visor.scale.z = 0.6;
    visor.position.set(0, 0.83, 0.15);
    const pack = box(0.28, 0.4, 0.14, std('#d8dbe4'), 0, 0.45, -0.2);
    astronaut.add(visor, pack);
    for (const side of [-1, 1]) {
        const arm = new Mesh(new CapsuleGeometry(0.06, 0.22, 4, 8), std('#eef0f5', 0.5, 0));
        arm.position.set(side * 0.27, 0.42, 0);
        arm.rotation.z = side * 0.35;
        const leg = new Mesh(new CapsuleGeometry(0.07, 0.18, 4, 8), std('#eef0f5', 0.5, 0));
        leg.position.set(side * 0.1, 0.06, 0);
        astronaut.add(arm, leg);
    }
    room.add(astronaut);
    pop(astronaut, 1.0);

    const pad = new Group();
    pad.position.set(-2.9, 3.78, -1.35);
    pad.rotation.x = -0.9;
    pad.add(box(1.05, 0.28, 0.5, black, 0, 0.3, 0));
    for (const side of [-1, 1]) {
        const grip = new Mesh(new SphereGeometry(0.22, 14, 10), black);
        grip.scale.set(0.9, 1.5, 1);
        grip.position.set(side * 0.43, 0.1, 0);
        pad.add(grip);
    }
    for (const [x, z, color] of [[0.28, 0.05, '#2b8f3b'], [0.38, -0.02, '#d4322c'], [0.18, -0.02, '#2a6fd6'], [0.28, -0.1, '#e8c332']] as const) {
        const button = new Mesh(new SphereGeometry(0.03, 8, 6), new MeshBasicMaterial({ color }));
        button.position.set(x, 0.45, z);
        pad.add(button);
    }
    room.add(pad);
    pop(pad, 1.1);

    const plants: Group[] = [];
    const plant = (x: number, y: number, z: number, scale: number, pot: string): void => {
        const group = new Group();
        group.position.set(x, y, z);
        group.scale.setScalar(scale);
        group.add(new Mesh(new CylinderGeometry(0.42, 0.32, 0.8, 20), std(pot, 0.8, 0)));
        const leaves = new Group();
        leaves.position.y = 0.75;
        for (let i = 0; i < 16; i += 1) {
            const leaf = new Mesh(new SphereGeometry(0.2, 8, 6), std(i % 3 ? '#2f7a34' : '#4a9a3a', 0.8, 0));
            leaf.scale.set(0.35, 1.5, 0.1);
            const angle = (i / 16) * Math.PI * 2;
            leaf.position.set(Math.sin(angle) * 0.22, 0.38 + (i % 4) * 0.06, Math.cos(angle) * 0.22);
            leaf.rotation.set(Math.cos(angle) * 0.7, 0, -Math.sin(angle) * 0.7);
            leaves.add(leaf);
        }
        group.add(leaves);
        plants.push(leaves);
        room.add(group);
        pop(group, 0.7 + plants.length * 0.2);
    };
    plant(-1.55, 3.76, -1.3, 0.8, '#ece9e4');
    plant(-5.15, 0.4, 0.2, 1.7, '#ece9e4');

    /* ---------- lights ---------- */
    const lights: Array<[string, number, number, number, number]> = [
        ['#2f5bff', 0, 3.1, 1.8, 36], ['#d93dff', -1.1, 1.3, 3.2, 26], ['#27d6ff', 3.4, 2, 2.8, 24], ['#2a5cff', 0, -0.7, 2.2, 22],
    ];
    const lamps: Array<{ light: any; base: number }> = [];
    for (const [color, x, y, z, power] of lights) {
        const light = new PointLight(color, power, 16, 1.3);
        light.position.set(x, y, z);
        room.add(light);
        lamps.push({ light, base: power });
    }
    // A pulse of light that spreads over the wall on the beat, and floating specks of light in the air.
    const wave = new Mesh(new TorusGeometry(1, 0.025, 8, 80), new MeshBasicMaterial({ color: '#4d7bff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
    wave.position.set(-1.1, 2.2, -1.9);
    room.add(wave);
    const specks = (count: number, color: string): Points => {
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i += 1) positions.set([(Math.random() - 0.5) * 13, Math.random() * 5.5 - 0.3, Math.random() * 4.5 - 1.7], i * 3);
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
        const points = new Points(geometry, new PointsMaterial({ color, size: 0.06, transparent: true, opacity: 0.7, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
        points.frustumCulled = false;
        return points;
    };
    const dust = [specks(70, '#6f8bff'), specks(50, '#ff62e8')];
    room.add(...dust);
    const soft = new DirectionalLight('#7b8cff', 0.55);
    soft.position.set(-3, 5, 8);

    /* ---------- movement ---------- */
    const wobble = [astronaut];
    const raycaster = new Raycaster();
    let yawBase = 0;
    let yaw = 0;
    let aimX = 0;
    let aimY = 0;
    let lookX = 0;
    let lookY = 0;
    let dragging = false;
    let moved = 0;
    let lastX = 0;
    let aspect = 1.8;
    let boost = 0; // jumps to 1 on a click, then fades
    let hue = 0;
    let hueTarget = 0;
    let signOn = true;
    let age = 0;
    let lastBeat = 0;
    let nextKey = 0;
    let frames = 0;
    let waveAge = 9;
    if (calm.matches) popIn.length = 0;
    else popIn.forEach(({ obj }) => obj.scale.setScalar(0.0001));
    const back = (n: number) => 1 + 2.2 * Math.pow(n - 1, 3) + 1.2 * Math.pow(n - 1, 2);
    const stage = new Stage(holder, (seconds, step) => {
        const t = calm.matches ? 0 : seconds;
        age += step;
        boost = Math.max(0, boost - step * 0.7);
        hue += (hueTarget - hue) * Math.min(1, step * 4);
        // 120 beats a minute. The kick is a short, sharp rise that fades.
        const phase = (t * 2) % 1;
        const beat = calm.matches ? 0 : Math.pow(Math.max(0, 1 - phase * 3), 2);
        const beatNo = Math.floor(t * 2);
        if (!calm.matches && beatNo !== lastBeat) {
            lastBeat = beatNo;
            if (beatNo % 4 === 0) waveAge = 0;
        }

        for (const { material, offset } of lit) {
            const color = (offset + t * 0.07 + hue) % 1;
            if (material.emissive) material.emissive.setHSL(color, 1, 0.5);
            else material.color.setHSL(color, 1, 0.55);
        }
        // Keyboard: a rainbow wave, and keys that get pressed at random.
        nextKey -= step;
        if (!calm.matches && nextKey <= 0) {
            nextKey = 0.05 + Math.random() * 0.12 - boost * 0.04;
            keys[Math.floor(Math.random() * keys.length)]!.press = 1;
        }
        for (const key of keys) {
            key.press = Math.max(0, key.press - step * 6);
            key.cap.position.y = key.y - key.press * 0.035;
            key.mat.color.setHSL((key.offset + t * 0.12 + hue) % 1, 1, 0.5 + key.press * 0.4);
        }
        // GPU strip: a light that runs along it.
        chase.forEach((bulb, i) => {
            const spot = (t * 6 + boost * 8) % (chase.length + 6);
            const glowAmount = Math.max(0, 1 - Math.abs(i - spot) / 4);
            bulb.color.setHSL((0.5 + hue + i * 0.01) % 1, 1, 0.12 + glowAmount * 0.5);
        });
        if (!calm.matches) {
            const spin = 6 + Math.sin(seconds * 0.5) * 2 + boost * 16;
            for (const fan of fans) fan.rotation.z -= step * spin;
            ringGlow.scale.setScalar(1 + beat * 0.08 + boost * 0.15);
            ringGlow.material.opacity = 0.35 + beat * 0.5;
            signPlate.material.opacity = signOn ? 0.88 + Math.sin(seconds * 7) * 0.04 + (Math.sin(seconds * 0.8) > 0.985 ? -0.5 : 0) : 0.12;
            wobble.forEach((item) => (item.position.y = 3.76 + Math.sin(seconds * 1.1) * 0.025));
            astronaut.rotation.y = Math.sin(seconds * 0.5) * 0.35;
            plants.forEach((leaves, i) => (leaves.rotation.z = Math.sin(seconds * 0.8 + i) * 0.03));
            // The mouse drifts around the pad.
            mouse.position.x = 2.0 + Math.sin(seconds * 0.7) * 0.4;
            mouse.position.z = 1.3 + Math.sin(seconds * 1.4) * 0.22;
            mouse.rotation.y = Math.cos(seconds * 0.7) * 0.4;
            mouseLine.position.set(mouse.position.x, 0.265, mouse.position.z);
            mouseLine.rotation.y = mouse.rotation.y;
            for (const { ring } of kick) ring.scale.setScalar(1 + beat * 0.14 + boost * 0.12);
            // Light moves along the desk, and the lamps swell with the music.
            lamps[1]!.light.position.x = -1.1 + Math.sin(seconds * 0.45) * 4.2;
            lamps.forEach(({ light, base }) => (light.intensity = base * (1 + beat * 0.25 + boost * 0.8)));
            waveAge += step;
            const spread = Math.min(waveAge / 1.6, 1);
            wave.scale.setScalar(0.6 + spread * 7);
            wave.material.opacity = (1 - spread) * 0.55;
            dust.forEach((cloud, n) => {
                const position = cloud.geometry.getAttribute('position');
                for (let i = 0; i < position.count; i += 1) {
                    let y = position.getY(i) + step * (0.12 + (i % 5) * 0.05 + boost * 0.5) * (n ? 1 : 0.8);
                    if (y > 5.4) y = -0.3;
                    position.setY(i, y);
                    position.setX(i, position.getX(i) + Math.sin(seconds * 0.6 + i) * 0.002);
                }
                position.needsUpdate = true;
            });
            frames += 1;
            if (frames % 2 === 0) drawScreen(seconds, beat, boost, hue);
        }
        // Everything pops into place, one after the other, the first time you see it.
        for (const { obj, target, delay } of popIn) {
            if (age > delay + 1) continue;
            obj.scale.setScalar(target * Math.max(0.0001, back(Math.min(Math.max((age - delay) / 0.85, 0), 1))));
        }

        const ease = Math.min(1, step * 3);
        lookX += (aimX - lookX) * ease;
        lookY += (aimY - lookY) * ease;
        yaw += (clamp(yawBase + lookX * 0.1, -0.7, 0.7) - yaw) * ease;
        const distance = clamp(5.1 / (0.315 * aspect), 11.5, 26) - (age < 2.2 && !calm.matches ? (1 - Math.min(age / 2.2, 1)) * -3 : 0) - boost * 0.4;
        const sway = calm.matches ? 0 : Math.sin(seconds * 0.35) * 0.05;
        stage.camera.position.set(Math.sin(yaw + sway) * distance, 2.0 - lookY * 0.4 + Math.sin(seconds * 0.8) * 0.02, Math.cos(yaw + sway) * distance);
        stage.camera.lookAt(0.3, 1.7, 0);
    }, (ratio) => {
        aspect = ratio;
    });
    stage.scene.add(room, soft, new HemisphereLight('#4a5cff', '#150a30', 0.9));
    stage.renderer.toneMappingExposure = 1.1;

    holder.classList.add('pc-ready');
    holder.addEventListener('pointerdown', (event: PointerEvent) => {
        dragging = true;
        moved = 0;
        lastX = event.clientX;
        holder.setPointerCapture(event.pointerId);
    });
    holder.addEventListener('pointermove', (event: PointerEvent) => {
        const bounds = holder.getBoundingClientRect();
        aimX = clamp(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -1, 1);
        aimY = clamp(((event.clientY - bounds.top) / bounds.height) * 2 - 1, -1, 1);
        if (!dragging) return;
        moved += Math.abs(event.clientX - lastX);
        yawBase = clamp(yawBase - (event.clientX - lastX) * 0.006, -0.7, 0.7);
        lastX = event.clientX;
    });
    // A click (not a drag) changes the colours of everything and makes the fans roar. Clicking the sign turns it off and on.
    holder.addEventListener('pointerup', (event: PointerEvent) => {
        dragging = false;
        if (moved > 5) return;
        const bounds = holder.getBoundingClientRect();
        raycaster.setFromCamera(new Vector2(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -(((event.clientY - bounds.top) / bounds.height) * 2 - 1)), stage.camera);
        if (raycaster.intersectObject(signPlate, false).length) signOn = !signOn;
        else {
            hueTarget += 0.22;
            boost = 1;
            waveAge = 0;
        }
    });
    holder.addEventListener('pointercancel', () => {
        dragging = false;
    });
    stage.start();
}
