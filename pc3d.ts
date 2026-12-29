/*
 * The gaming PC on the page, built from simple shapes with three.js.
 * There is no model file to download. Drag to turn it; it also turns slowly by itself.
 */
import {
  BoxGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  PointLight, TorusGeometry, type Material,
} from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { Stage } from './storm/stage.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const dark = (color: string, roughness = 0.6, metalness = 0.3) => new MeshStandardMaterial({ color, roughness, metalness });

function box(w: number, h: number, d: number, material: Material, x = 0, y = 0, z = 0): Mesh {
    const mesh = new Mesh(new BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    return mesh;
}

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
    const pc = new Group();
    const lit: Array<{ material: MeshStandardMaterial; offset: number }> = [];
    const glowing = (offset: number): MeshStandardMaterial => {
        const material = new MeshStandardMaterial({ color: '#111', emissive: '#00aaff', emissiveIntensity: 2.2, roughness: 0.4 });
        lit.push({ material, offset });
        return material;
    };
    const fans: Group[] = [];
    const makeFan = (radius: number, offset: number): Group => {
        const fan = new Group();
        fan.add(new Mesh(new TorusGeometry(radius, 0.018, 8, 36), glowing(offset)));
        fan.add(new Mesh(new CylinderGeometry(radius * 0.22, radius * 0.22, 0.03, 16).rotateX(Math.PI / 2), dark('#15171c')));
        for (let i = 0; i < 9; i += 1) {
            const blade = box(radius * 0.62, 0.028, 0.012, dark('#1b1e25'));
            blade.position.set(Math.cos((i / 9) * Math.PI * 2) * radius * 0.5, Math.sin((i / 9) * Math.PI * 2) * radius * 0.5, 0);
            blade.rotation.z = (i / 9) * Math.PI * 2 + 0.5;
            fan.add(blade);
        }
        fans.push(fan);
        return fan;
    };

    const shell = dark('#0f1116', 0.5, 0.6);
    const panel = dark('#161920', 0.55, 0.5);
    // Case: base, roof, back, front and a thin frame.
    pc.add(box(1.04, 0.07, 2.2, shell, 0, -1, 0), box(1.04, 0.07, 2.2, shell, 0, 1, 0), box(1.04, 2.07, 0.07, shell, 0, 0, -1.07));
    pc.add(box(1.04, 2.07, 0.09, panel, 0, 0, 1.06));
    pc.add(box(0.05, 2.07, 0.05, shell, 0.5, 0, 1.0), box(0.05, 2.07, 0.05, shell, -0.5, 0, 1.0));
    // Front: three glowing fans behind a mesh, and a light strip.
    for (let i = 0; i < 3; i += 1) {
        const fan = makeFan(0.3, i * 0.12);
        fan.position.set(0, -0.62 + i * 0.64, 1.115);
        pc.add(fan);
    }
    pc.add(box(0.03, 1.9, 0.02, glowing(0.5), 0.46, 0, 1.115));
    // Glass sides, so you can see inside from both directions.
    const glass = new MeshPhysicalMaterial({ color: '#8fb4ff', transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0, depthWrite: false });
    pc.add(box(0.02, 1.95, 2.05, glass, 0.52, 0, 0), box(0.02, 1.95, 2.05, glass, -0.52, 0, 0));
    // Motherboard against the back of the right side, with the parts on it.
    pc.add(box(0.03, 1.55, 1.5, dark('#10161f', 0.7, 0.2), 0.4, 0.12, 0.05));
    const cooler = new Mesh(new CylinderGeometry(0.16, 0.16, 0.14, 24).rotateZ(Math.PI / 2), dark('#262a33', 0.35, 0.8));
    cooler.position.set(0.32, 0.38, -0.18);
    pc.add(cooler);
    const coolerRing = new Mesh(new TorusGeometry(0.17, 0.014, 8, 28).rotateY(Math.PI / 2), glowing(0.2));
    coolerRing.position.set(0.25, 0.38, -0.18);
    pc.add(coolerRing);
    for (let i = 0; i < 4; i += 1) {
        pc.add(box(0.05, 0.56, 0.03, dark('#1b1e25'), 0.35, 0.62, -0.62 + i * 0.09));
        pc.add(box(0.055, 0.035, 0.034, glowing(0.3 + i * 0.1), 0.35, 0.92, -0.62 + i * 0.09));
    }
    // Graphics card with three fans, lying across the middle.
    pc.add(box(0.2, 0.2, 1.25, dark('#171a21', 0.35, 0.7), 0.24, -0.12, 0.14));
    pc.add(box(0.012, 0.02, 1.2, glowing(0.6), 0.14, -0.02, 0.14));
    for (let i = 0; i < 3; i += 1) {
        const fan = makeFan(0.17, 0.5 + i * 0.1);
        fan.rotation.y = -Math.PI / 2;
        fan.position.set(0.13, -0.12, -0.28 + i * 0.42);
        pc.add(fan);
    }
    // Power supply under a cover, and a fan at the back.
    pc.add(box(0.94, 0.36, 1.3, dark('#0a0b0f', 0.5, 0.6), 0, -0.78, -0.3), box(0.94, 0.012, 1.0, glowing(0.9), 0, -0.598, -0.3));
    const rear = makeFan(0.16, 0.7);
    rear.position.set(0, 0.55, -1.03);
    pc.add(rear);
    // Feet and a glowing ring on the floor.
    const floor = new Mesh(new TorusGeometry(1.7, 0.02, 8, 64).rotateX(Math.PI / 2), glowing(0));
    floor.position.y = -1.25;
    for (const [x, z] of [[-0.42, -0.9], [0.42, -0.9], [-0.42, 0.9], [0.42, 0.9]]) pc.add(box(0.12, 0.12, 0.12, shell, x, -1.1, z));
    const stand = new Group();
    stand.add(pc, floor);

    const inside = new PointLight('#4fa8ff', 3, 6, 1.5);
    inside.position.set(0, 0, 0.1);
    const key = new DirectionalLight('#ffffff', 1.1);
    key.position.set(3, 4, 5);
    const back = new DirectionalLight('#6f8bff', 1.3);
    back.position.set(-4, 3, -3);

    let yaw = -0.6;
    let spin = 0.12;
    let dragging = false;
    let lastX = 0;
    const stage = new Stage(holder, (seconds, step) => {
        if (!dragging) {
            yaw += spin * step;
            spin += ((calm.matches ? 0 : 0.22) - spin) * Math.min(1, step * 1.2);
        }
        stand.rotation.y = yaw;
        stand.position.y = calm.matches ? 0 : Math.sin(seconds * 0.9) * 0.04;
        for (const { material, offset } of lit) material.emissive.setHSL((seconds * 0.08 + offset) % 1, 1, 0.5);
        if (!calm.matches) for (const fan of fans) fan.rotation.z -= step * 7;
        inside.color.setHSL((seconds * 0.08 + 0.3) % 1, 1, 0.55);
    }, (aspect) => {
        stage.camera.position.set(0, 0.7, aspect < 1 ? 6.4 + (1 - aspect) * 4 : 6.4);
        stage.camera.lookAt(0, -0.05, 0);
    });
    stage.scene.add(stand, inside, key, back, new HemisphereLight('#4a5a85', '#0a0a10', 0.7));

    holder.classList.add('pc-ready');
    holder.addEventListener('pointerdown', (event: PointerEvent) => {
        dragging = true;
        lastX = event.clientX;
        holder.setPointerCapture(event.pointerId);
    });
    holder.addEventListener('pointermove', (event: PointerEvent) => {
        if (!dragging) return;
        const move = event.clientX - lastX;
        lastX = event.clientX;
        yaw += move * 0.011;
        spin = move * 0.2;
    });
    const release = (): void => {
        dragging = false;
    };
    holder.addEventListener('pointerup', release);
    holder.addEventListener('pointercancel', release);
    stage.start();
}
