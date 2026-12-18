/*
 * Hero 3D scene (three.js). Loaded only when the hero is on screen and the visitor has not asked for less motion.
 * A slowly turning wireframe knot, a ring of particles and a soft pointer parallax. If WebGL is unavailable
 * the canvas is simply removed and the page looks the same as before, just without the background.
 */

const THREE_URL = 'https://unpkg.com/three@0.160.0/build/three.module.js';

// three.js is loaded from a URL at run time, so its types are not known to the compiler.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ThreeModule = any;

export function setupHero3D(): void {
    const canvas = document.querySelector<HTMLCanvasElement>('#hero-canvas');
    const hero = document.querySelector<HTMLElement>('.hero');
    if (!canvas || !hero) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let started = false;

    const start = async (): Promise<void> => {
        if (started) return;
        started = true;
        try {
            const THREE: ThreeModule = await import(/* @vite-ignore */ THREE_URL);
            run(THREE, canvas, hero, reduced);
        } catch {
            canvas.remove();
        }
    };

    if (!('IntersectionObserver' in window)) {
        void start();
        return;
    }
    const observer = new IntersectionObserver((entries, obs) => {
        if (entries.some((e) => e.isIntersecting)) {
            void start();
            obs.disconnect();
        }
    });
    observer.observe(hero);
}

function run(THREE: ThreeModule, canvas: HTMLCanvasElement, hero: HTMLElement, reduced: boolean): void {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 9);

    const accent = new THREE.Color(0x38a3ff);
    const group = new THREE.Group();
    scene.add(group);

    // Wireframe knot
    const knot = new THREE.Mesh(
        new THREE.TorusKnotGeometry(1.7, 0.42, 160, 18, 2, 3),
        new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.35 })
    );
    group.add(knot);

    // Inner solid core with a faint edge
    const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.9, 1),
        new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.5 })
    );
    group.add(core);

    // Particle ring
    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const radius = 3.4 + Math.random() * 3.6;
        const angle = Math.random() * Math.PI * 2;
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 4.2;
        positions[i * 3 + 2] = Math.sin(angle) * radius * 0.7 - 1;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(
        geometry,
        new THREE.PointsMaterial({ color: 0xcfe6ff, size: 0.035, transparent: true, opacity: 0.7, depthWrite: false })
    );
    scene.add(particles);

    const resize = (): void => {
        const { width, height } = hero.getBoundingClientRect();
        renderer.setSize(width, height, false);
        camera.aspect = width / Math.max(height, 1);
        // Keep the knot to the side of the headline on wide screens, behind it on narrow ones.
        group.position.x = width > 900 ? 4.2 : 0;
        group.position.y = width > 900 ? 0.4 : 3.2;
        group.scale.setScalar(width > 900 ? 1 : 0.7);
        camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    const pointer = { x: 0, y: 0 };
    window.addEventListener('pointermove', (e: PointerEvent) => {
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    });

    let visible = true;
    new IntersectionObserver((entries) => {
        visible = entries.some((e) => e.isIntersecting);
    }).observe(hero);

    const clock = new THREE.Clock();
    const frame = (): void => {
        if (visible && !document.hidden) {
            const t = clock.getElapsedTime();
            knot.rotation.x = t * 0.12;
            knot.rotation.y = t * 0.18;
            core.rotation.x = -t * 0.3;
            core.rotation.y = t * 0.22;
            particles.rotation.y = t * 0.03;
            group.position.z = Math.sin(t * 0.6) * 0.2;
            camera.position.x += (pointer.x * 0.9 - camera.position.x) * 0.04;
            camera.position.y += (-pointer.y * 0.6 - camera.position.y) * 0.04;
            camera.lookAt(0, 0, 0);
            renderer.render(scene, camera);
        }
        if (!reduced) requestAnimationFrame(frame);
    };
    frame(); // with reduced motion this draws one still frame and stops
    canvas.classList.add('ready');
}

/* Small 3D tilt on cards that follow the pointer. Skipped for touch and reduced motion. */
export function setupTilt(): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover)').matches) return;
    document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((card) => {
        card.addEventListener('pointermove', (e: PointerEvent) => {
            const r = card.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5;
            const y = (e.clientY - r.top) / r.height - 0.5;
            card.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateZ(0)`;
        });
        card.addEventListener('pointerleave', () => {
            card.style.transform = '';
        });
    });
}
