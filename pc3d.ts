/*
 * The gaming desk on the page, built from simple shapes with three.js. No model file is downloaded.
 * Drag to look around. The lights, fans, keyboard and screen are all animated.
 */
import {
  BoxGeometry, CanvasTexture, CapsuleGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, SphereGeometry, SRGBColorSpace, TorusGeometry,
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
const wallpaper = () => picture(1024, 576, (c, w, h) => {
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
    c.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    c.shadowColor = '#ff3fe0';
    c.shadowBlur = 30;
    c.lineWidth = 10;
    c.beginPath();
    c.arc(w / 2, h * 0.46, 115, 0, Math.PI * 2);
    c.stroke();
    c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,0.3)';
    c.fillRect(w / 2 - 120, h * 0.7, 240, 4);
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
});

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
    const screen = new Mesh(new PlaneGeometry(4.3, 2.42), new MeshBasicMaterial({ map: wallpaper(), toneMapped: false }));
    screen.position.set(0, 2.15, 0.07);
    const ringGlow = new Mesh(new TorusGeometry(0.62, 0.03, 10, 64), new MeshBasicMaterial({ color: '#ff5ae6', toneMapped: false, transparent: true, opacity: 0.9 }));
    ringGlow.position.set(0, 2.33, 0.08);
    monitor.add(screen, ringGlow);
    room.add(monitor);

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
    const columns = Array.from({ length: 15 }, (_, i) => glow(i * 0.045, true));
    for (let row = 0; row < 5; row += 1) {
        for (let col = 0; col < 15; col += 1) {
            if (row === 4 && col > 3 && col < 11) continue; // space bar goes here
            board.add(box(0.17, 0.07, 0.17, std('#14161d', 0.5, 0.2), -1.5 + col * 0.215, 0.13, -0.42 + row * 0.2));
            const legend = new Mesh(new PlaneGeometry(0.11, 0.11).rotateX(-Math.PI / 2), columns[col]);
            legend.position.set(-1.5 + col * 0.215, 0.168, -0.42 + row * 0.2);
            board.add(legend);
        }
    }
    board.add(box(1.5, 0.07, 0.17, std('#14161d', 0.5, 0.2), -0.45 + 0.2, 0.13, 0.38));
    board.add(box(1.3, 0.012, 0.05, glow(0.5, true), -0.25, 0.167, 0.38));
    room.add(board);
    const mouse = new Mesh(new SphereGeometry(0.3, 18, 12), std('#101219', 0.35, 0.4));
    mouse.scale.set(0.7, 0.4, 1.15);
    mouse.position.set(2.0, 0.13, 1.3);
    room.add(mouse, box(0.04, 0.012, 0.4, glow(0.8, true), 2.0, 0.265, 1.3));

    /* ---------- speakers with light rings ---------- */
    const speaker = (x: number, z: number, offset: number): void => {
        const unit = new Group();
        unit.position.set(x, 0, z);
        unit.add(box(1, 1.5, 0.9, black, 0, 0.75, 0));
        for (const [y, radius] of [[1.0, 0.28], [0.4, 0.17]] as const) {
            const ring = new Mesh(new TorusGeometry(radius, radius * 0.18, 10, 40), glow(offset + y * 0.2, true));
            ring.position.set(0, y, 0.46);
            unit.add(ring);
            const cone = new Mesh(new CylinderGeometry(radius * 0.78, radius * 0.5, 0.05, 24).rotateX(Math.PI / 2), std('#090a0e', 0.7, 0.2));
            cone.position.set(0, y, 0.45);
            unit.add(cone);
        }
        room.add(unit);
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
    tower.add(box(0.52, 0.02, 1.85, glow(0.55), 0.45, -0.24, 0));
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

    /* ---------- things on the shelf and wall ---------- */
    const signPlate = new Mesh(new PlaneGeometry(1.2, 1.2), new MeshBasicMaterial({ map: signTexture(), transparent: true, toneMapped: false }));
    signPlate.position.set(-0.05, 4.4, -1.35);
    room.add(signPlate, box(1.3, 0.1, 0.4, black, -0.05, 3.81, -1.35), box(0.03, 1.2, 0.03, glow(0.52, true), -0.67, 4.4, -1.35));
    const frame = (texture: CanvasTexture, x: number, y: number, w: number, h: number, tilt = 0): void => {
        const group = new Group();
        group.position.set(x, y, -1.9);
        group.rotation.z = tilt;
        group.add(box(w + 0.14, h + 0.14, 0.06, black), new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: texture, toneMapped: false })));
        group.children[1]!.position.z = 0.04;
        room.add(group);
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
    };
    plant(-1.55, 3.76, -1.3, 0.8, '#ece9e4');
    plant(-5.15, 0.4, 0.2, 1.7, '#ece9e4');

    /* ---------- lights ---------- */
    const lights: Array<[string, number, number, number, number]> = [
        ['#2f5bff', 0, 3.1, 1.8, 36], ['#d93dff', -1.1, 1.3, 3.2, 26], ['#27d6ff', 3.4, 2, 2.8, 24], ['#2a5cff', 0, -0.7, 2.2, 22],
    ];
    for (const [color, x, y, z, power] of lights) {
        const light = new PointLight(color, power, 16, 1.3);
        light.position.set(x, y, z);
        room.add(light);
    }
    const soft = new DirectionalLight('#7b8cff', 0.55);
    soft.position.set(-3, 5, 8);

    /* ---------- movement ---------- */
    const wobble = [astronaut];
    let yawBase = 0;
    let yaw = 0;
    let aimX = 0;
    let aimY = 0;
    let lookX = 0;
    let lookY = 0;
    let dragging = false;
    let lastX = 0;
    let aspect = 1.8;
    const stage = new Stage(holder, (seconds, step) => {
        const t = calm.matches ? 0 : seconds;
        for (const { material, offset } of lit) {
            const hue = (offset + t * 0.07) % 1;
            if (material.emissive) material.emissive.setHSL(hue, 1, 0.5);
            else material.color.setHSL(hue, 1, 0.55);
        }
        if (!calm.matches) {
            for (const fan of fans) fan.rotation.z -= step * 6;
            const pulse = 1 + Math.sin(seconds * 1.8) * 0.04;
            ringGlow.scale.setScalar(pulse);
            ringGlow.material.opacity = 0.7 + Math.sin(seconds * 1.8) * 0.25;
            signPlate.material.opacity = 0.88 + Math.sin(seconds * 7) * 0.04 + (Math.sin(seconds * 0.8) > 0.985 ? -0.5 : 0);
            wobble.forEach((item) => (item.position.y = 3.76 + Math.sin(seconds * 1.1) * 0.025));
            astronaut.rotation.y = Math.sin(seconds * 0.5) * 0.35;
            plants.forEach((leaves, i) => (leaves.rotation.z = Math.sin(seconds * 0.8 + i) * 0.03));
        }
        const ease = Math.min(1, step * 3);
        lookX += (aimX - lookX) * ease;
        lookY += (aimY - lookY) * ease;
        yaw += (clamp(yawBase + lookX * 0.1, -0.7, 0.7) - yaw) * ease;
        const distance = clamp(5.1 / (0.315 * aspect), 11.5, 26);
        const sway = calm.matches ? 0 : Math.sin(seconds * 0.35) * 0.05;
        stage.camera.position.set(Math.sin(yaw + sway) * distance, 2.0 - lookY * 0.4, Math.cos(yaw + sway) * distance);
        stage.camera.lookAt(0.3, 1.7, 0);
    }, (ratio) => {
        aspect = ratio;
    });
    stage.scene.add(room, soft, new HemisphereLight('#4a5cff', '#150a30', 0.9));
    stage.renderer.toneMappingExposure = 1.1;

    holder.classList.add('pc-ready');
    holder.addEventListener('pointerdown', (event: PointerEvent) => {
        dragging = true;
        lastX = event.clientX;
        holder.setPointerCapture(event.pointerId);
    });
    holder.addEventListener('pointermove', (event: PointerEvent) => {
        const bounds = holder.getBoundingClientRect();
        aimX = clamp(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -1, 1);
        aimY = clamp(((event.clientY - bounds.top) / bounds.height) * 2 - 1, -1, 1);
        if (!dragging) return;
        yawBase = clamp(yawBase - (event.clientX - lastX) * 0.006, -0.7, 0.7);
        lastX = event.clientX;
    });
    const release = (): void => {
        dragging = false;
    };
    holder.addEventListener('pointerup', release);
    holder.addEventListener('pointercancel', release);
    stage.start();
}
