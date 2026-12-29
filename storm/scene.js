/** The storm: night sky, forest, rain, lightning and Thor on his rock, with the Toronto skyline far behind. */
import { AdditiveBlending, BufferGeometry, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, HemisphereLight, IcosahedronGeometry, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Points, PointsMaterial, ShaderMaterial, SphereGeometry, TorusGeometry, BoxGeometry, Vector2, } from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { Stage } from "./stage.js";
import { makeBolt, ribbon, seeded } from "./bolt.js";
import { Thor } from "./thor.js";
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const WIND_UP = 0.55; // seconds of crouching before the lift
const RAISE = 0.75; // seconds to lift the hammer
const HOLD = 1.7; // seconds the hammer stays up after the hit
const LOWER = 0.85;
const PAUSE = 2.4; // at least this long between strikes, so the page never flickers
const RAIN = 900;
const EMBERS = 70;
const clamp = (n) => Math.min(Math.max(n, 0), 1);
const ease = (t) => t * t * (3 - 2 * t);
/** Rises a little past 1 and settles back, like a real swing. */
const easeOutBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
const vertex = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const noiseCode = `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }`;
const skyShader = {
    vertexShader: vertex,
    fragmentShader: `
    varying vec2 vUv;
    uniform float time, flash, ambient;
    uniform vec2 hit;
    ${noiseCode}
    float clouds(vec2 p) {
      float sum = 0.0, size = 0.5;
      for (int i = 0; i < 5; i++) { sum += noise(p) * size; p = p * 2.03 + 11.7; size *= 0.5; }
      return sum;
    }
    void main() {
      vec2 uv = vUv;
      vec2 p = uv * vec2(5.0, 3.6);
      float drift = time * 0.035;
      float c = clouds(p + vec2(drift, 0.0) + clouds(p * 1.4 - drift) * 1.3);
      vec3 col = mix(vec3(0.045, 0.075, 0.15), vec3(0.01, 0.018, 0.045), smoothstep(0.2, 0.9, uv.y));
      col += vec3(0.07, 0.11, 0.21) * smoothstep(0.3, 0.85, c) * (0.9 + ambient * 2.5);
      col += vec3(0.05, 0.09, 0.18) * exp(-pow((uv.y - 0.37) / 0.08, 2.0));
      for (int layer = 0; layer < 3; layer++) {
        float f = float(layer);
        float x = uv.x * (7.0 + f * 6.0) + f * 3.7;
        float id = floor(x);
        float r = hash(vec2(id, f));
        float width = (0.1 + r * 0.1) * (1.0 - f * 0.25);
        float trunk = 1.0 - smoothstep(width * 0.6, width, abs(x - (id + 0.25 + r * 0.5)));
        trunk *= step(0.4, hash(vec2(id * 1.7, f + 5.0))) * smoothstep(0.3, 0.5, uv.y);
        col = mix(col, mix(vec3(0.004, 0.007, 0.014), vec3(0.016, 0.026, 0.05), f / 2.0), trunk * (0.9 - f * 0.12));
      }
      float near = exp(-distance(uv * vec2(1.6, 1.0), hit * vec2(1.6, 1.0)) * 3.0);
      col += vec3(0.95, 0.66, 0.2) * flash * near * (0.35 + c);
      col += vec3(0.05, 0.07, 0.13) * flash;
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
};
const smokeShader = {
    vertexShader: vertex,
    fragmentShader: `
    varying vec2 vUv;
    uniform float time, flash;
    ${noiseCode}
    void main() {
      vec2 p = vUv * vec2(6.0, 2.2);
      float n = noise(p + vec2(time * 0.08, 0.0)) * 0.6 + noise(p * 2.1 - vec2(time * 0.05, time * 0.03)) * 0.4;
      float fade = smoothstep(0.0, 0.25, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x)) * smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
      float a = smoothstep(0.3, 0.85, n) * fade * (0.3 + flash * 0.45);
      vec3 tint = mix(vec3(0.2, 0.3, 0.5), vec3(0.95, 0.68, 0.16), min(flash * 1.4, 1.0));
      gl_FragColor = vec4(tint * a, a);
      #include <colorspace_fragment>
    }`,
};
export class Storm {
    constructor(box, onHit) {
        this.onHit = onHit;
        this.thor = new Thor();
        this.world = new Group();
        this.skyline = new Group();
        this.framing = new Group();
        this.canopy = [];
        this.planeLight = new MeshBasicMaterial({ color: "#ff3b30" });
        this.sky = new ShaderMaterial({ ...skyShader, uniforms: { time: { value: 0 }, flash: { value: 0 }, ambient: { value: 0 }, hit: { value: new Vector2(0.5, 0.9) } }, depthWrite: false });
        this.smoke = new ShaderMaterial({ ...smokeShader, uniforms: { time: { value: 0 }, flash: { value: 0 } }, transparent: true, depthWrite: false, blending: AdditiveBlending });
        this.boltLight = new PointLight("#ffb84a", 0, 16, 1.3);
        this.hammerLight = new PointLight("#ffb84a", 0.6, 5, 1.6);
        this.headLight = new PointLight("#ffc65c", 0, 7, 1.4);
        this.core = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ color: "#fff6d6", transparent: true, side: DoubleSide, depthWrite: false }));
        this.halo = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ color: "#ffae1a", transparent: true, side: DoubleSide, depthWrite: false, blending: AdditiveBlending }));
        this.ring = new Mesh(new TorusGeometry(1, 0.035, 8, 64), new MeshBasicMaterial({ color: "#ffc65c", transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
        this.emberSpeed = new Float32Array(EMBERS);
        this.random = seeded(Date.now());
        this.mainBolt = [];
        this.aura = [];
        this.tipZ = 0;
        this.crawl = 0;
        /** Seconds since the strike was called, or null when nothing is happening. */
        this.age = null;
        this.hasHit = false;
        this.restruck = false;
        this.rested = PAUSE;
        this.untilNext = 1.2;
        this.untilFlash = 3;
        this.flashAge = 99;
        // Pointer, smoothed so the camera drifts instead of jumping.
        this.aimX = 0;
        this.aimY = 0;
        this.lookX = 0;
        this.lookY = 0;
        this.cam = { x: 0, y: 0.35, z: 10.6, look: 2.3 };
        this.push = 0;
        this.stage = new Stage(box, (seconds, step) => this.frame(seconds, step), (aspect) => this.fit(aspect));
        const { scene } = this.stage;
        this.stage.renderer.toneMappingExposure = 1.25;
        const sky = new Mesh(new PlaneGeometry(46, 26), this.sky);
        sky.position.set(0, 4, -14);
        sky.renderOrder = -1;
        const ground = new Mesh(new PlaneGeometry(70, 40), new MeshBasicMaterial({ color: "#03060b" }));
        ground.rotation.x = -Math.PI / 2;
        ground.position.set(0, -1.6, -8);
        const rim = new DirectionalLight("#7aa0ff", 2.4); // cold light from behind shows his outline
        rim.position.set(-4, 5, -4);
        const rimRight = new DirectionalLight("#5f7fd0", 1.2);
        rimRight.position.set(5, 4, -3);
        const front = new DirectionalLight("#ffe1b8", 1.5);
        front.position.set(3, 2.5, 6);
        this.boltLight.position.set(0, 4, 1.5);
        this.headLight.position.set(0, 3.1, -0.8);
        this.world.add(this.thor.body, this.makeRocks(), this.boltLight, this.hammerLight, this.headLight, this.core, this.halo, this.ring);
        this.ring.rotation.x = Math.PI / 2;
        this.ring.position.y = -0.02;
        this.core.visible = this.halo.visible = false;
        this.halo.frustumCulled = this.core.frustumCulled = false;
        this.thor.body.rotation.y = 0.18;
        for (const [x, z, size] of [[0, 1.1, 1], [-0.4, 0.2, 1.3], [0.9, -0.6, 1.5]]) {
            const cloud = new Mesh(new PlaneGeometry(7 * size, 2.2 * size), this.smoke);
            cloud.position.set(x, -0.35, z);
            cloud.renderOrder = 2;
            this.world.add(cloud);
        }
        this.makeSkyline();
        this.makeFraming();
        [this.rain, this.speeds] = this.makeRain();
        this.embers = this.makeEmbers();
        scene.add(sky, ground, this.skyline, this.framing, new HemisphereLight("#4f6aa0", "#0b0e14", 0.85), rim, rimRight, front, this.world, this.rain, this.embers);
        const area = box.parentElement ?? box;
        area.addEventListener("pointermove", (event) => {
            const bounds = box.getBoundingClientRect();
            this.aimX = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1));
            this.aimY = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height) * 2 - 1));
        });
        this.stage.start();
    }
    /** Thor crouches, lifts the hammer and the sky answers. */
    strike() {
        if (this.age !== null || this.rested < PAUSE)
            return;
        this.age = 0;
        this.hasHit = this.restruck = false;
    }
    fit(aspect) {
        const wide = aspect > 1.15;
        // Wide screen: Thor on the right, words on the left. Phone: Thor in the middle.
        this.world.position.x = wide ? Math.min(aspect * 1.3, 2.7) : 0;
        this.cam = { x: 0, y: 0.35, z: wide ? 10.6 : 11.4, look: wide ? 2.3 : 2.45 };
        this.skyline.position.set(wide ? this.world.position.x + 2.6 : 1.2, -1.5, -9);
        const edge = 4.28 * aspect * 0.93;
        this.framing.children[0].position.x = -edge;
        this.framing.children[1].position.x = edge;
    }
    makeRocks() {
        const cliff = new Group();
        const random = seeded(12);
        const stone = new MeshStandardMaterial({ color: "#2d343d", roughness: 0.95, flatShading: true });
        const moss = new MeshStandardMaterial({ color: "#3b5a2c", roughness: 1, flatShading: true });
        const rocks = [[0, -1.02, 0, 1.05], [-1.15, -1.35, 0.1, 0.95], [1.2, -1.45, -0.1, 1], [-2.1, -1.95, -0.3, 1.1], [2.2, -2, -0.4, 1.1], [0.4, -1.9, 0.7, 1.1]];
        rocks.forEach(([x, y, z, size], index) => {
            const geometry = new IcosahedronGeometry(size, 2);
            const position = geometry.getAttribute("position");
            // Corners that share a place must move together, or the rock would tear open.
            const moved = new Map();
            for (let i = 0; i < position.count; i += 1) {
                const key = [position.getX(i), position.getY(i), position.getZ(i)].map((n) => n.toFixed(3)).join();
                const push = moved.get(key) ?? 0.88 + random() * 0.2;
                moved.set(key, push);
                position.setXYZ(i, position.getX(i) * push * 1.25, Math.min(position.getY(i) * push, size * 0.92), position.getZ(i) * push);
            }
            geometry.computeVertexNormals();
            const rock = new Mesh(geometry, stone);
            rock.position.set(x, y, z);
            cliff.add(rock);
            if (index < 3) {
                const patch = new Mesh(new IcosahedronGeometry(size * 0.5, 1), moss);
                patch.scale.set(1.2, 0.18, 0.9);
                patch.position.set(x + (random() - 0.5) * size * 0.8, y + size * 0.86, z + (random() - 0.2) * size * 0.4);
                cliff.add(patch);
            }
        });
        return cliff;
    }
    /** The city far behind him, with the CN Tower, as a plain dark shape. */
    makeSkyline() {
        const dark = new MeshBasicMaterial({ color: "#050912" });
        const random = seeded(77);
        for (let i = 0; i < 16; i += 1) {
            const height = 0.5 + random() * 1.5;
            const width = 0.35 + random() * 0.45;
            const block = new Mesh(new BoxGeometry(width, height, 0.6), dark);
            block.position.set(-2.8 + i * 0.36 + random() * 0.1, height / 2, 0);
            this.skyline.add(block);
        }
        const shaft = new Mesh(new CylinderGeometry(0.05, 0.11, 4.6, 10), dark);
        shaft.position.set(1.1, 2.3, 0.1);
        const pod = new Mesh(new SphereGeometry(0.26, 14, 10), dark);
        pod.scale.y = 0.55;
        pod.position.set(1.1, 3.35, 0.1);
        const needle = new Mesh(new ConeGeometry(0.035, 1.1, 8), dark);
        needle.position.set(1.1, 4.95, 0.1);
        const beacon = new Mesh(new SphereGeometry(0.04, 8, 6), this.planeLight);
        beacon.position.set(1.1, 5.5, 0.1);
        this.skyline.add(shaft, pod, needle, beacon);
    }
    /** Trees close to the camera on both sides, and leaves across the top corners. */
    makeFraming() {
        const bark = new MeshStandardMaterial({ color: "#070a12", roughness: 1 });
        const leaves = new MeshStandardMaterial({ color: "#0e2230", roughness: 1, flatShading: true });
        const random = seeded(5);
        for (const side of [-1, 1]) {
            const tree = new Group();
            const trunk = new Mesh(new CylinderGeometry(0.45, 0.75, 20, 10), bark);
            trunk.position.set(0, 4.5, -3);
            tree.add(trunk);
            const canopy = new Group();
            canopy.position.set(0, 6.4, -3);
            for (let i = 0; i < 9; i += 1) {
                const leaf = new Mesh(new IcosahedronGeometry(0.8 + random() * 0.7, 1), leaves);
                leaf.scale.y = 0.45;
                leaf.position.set(-side * (0.2 + random() * 2.6), (random() - 0.5) * 1.1, random() * 0.8);
                canopy.add(leaf);
            }
            tree.add(canopy);
            this.canopy.push(canopy);
            this.framing.add(tree);
        }
    }
    makeRain() {
        const points = new Float32Array(RAIN * 6);
        const speeds = new Float32Array(RAIN);
        for (let i = 0; i < RAIN; i += 1) {
            const x = (this.random() - 0.5) * 18;
            const y = this.random() * 12 - 3;
            const z = this.random() * 8 - 5;
            const length = 0.16 + this.random() * 0.22;
            points.set([x, y, z, x + length * 0.18, y + length, z], i * 6);
            speeds[i] = 9 + this.random() * 7;
        }
        const geometry = new BufferGeometry();
        geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
        const lines = new LineSegments(geometry, new LineBasicMaterial({ color: "#9fb4d8", transparent: true, opacity: 0.3 }));
        lines.frustumCulled = false;
        return [lines, speeds];
    }
    /** Small gold sparks drifting up through the trees. */
    makeEmbers() {
        const points = new Float32Array(EMBERS * 3);
        for (let i = 0; i < EMBERS; i += 1) {
            points.set([(this.random() - 0.5) * 16, this.random() * 8 - 1, this.random() * 7 - 5], i * 3);
            this.emberSpeed[i] = 0.12 + this.random() * 0.3;
        }
        const geometry = new BufferGeometry();
        geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
        const sparks = new Points(geometry, new PointsMaterial({ color: "#ffb84a", size: 0.07, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }));
        sparks.frustumCulled = false;
        return sparks;
    }
    moveRain(step) {
        const position = this.rain.geometry.getAttribute("position");
        for (let i = 0; i < RAIN; i += 1) {
            let drop = this.speeds[i] * step;
            if (position.getY(i * 2) < -3)
                drop -= 12;
            for (const end of [i * 2, i * 2 + 1]) {
                position.setY(end, position.getY(end) - drop);
                position.setX(end, position.getX(end) - drop * 0.18);
            }
        }
        position.needsUpdate = true;
    }
    moveEmbers(seconds, step) {
        const position = this.embers.geometry.getAttribute("position");
        for (let i = 0; i < EMBERS; i += 1) {
            let y = position.getY(i) + this.emberSpeed[i] * step;
            if (y > 7.5)
                y = -1;
            position.setY(i, y);
            position.setX(i, position.getX(i) + Math.sin(seconds * 0.8 + i) * 0.003);
        }
        position.needsUpdate = true;
    }
    /** Builds the bolt and the arcs around him from the current shapes. */
    drawBolt() {
        for (const [mesh, thickness] of [[this.core, 0.07], [this.halo, 0.26]]) {
            const around = this.aura.flatMap((branch, i) => ribbon(branch, thickness * 0.75, i % 2 ? 0.7 : -0.7));
            const corners = [...this.mainBolt.flatMap((branch) => ribbon(branch, thickness, this.tipZ)), ...around];
            mesh.geometry.dispose();
            mesh.geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(corners, 3));
            mesh.visible = true;
        }
    }
    /** Short golden arcs that wrap around his body. They are drawn again and again, so they crawl. */
    makeAura() {
        this.aura = Array.from({ length: 7 }, (_, i) => {
            const side = i % 2 ? 1 : -1;
            const y = 0.4 + i * 0.5;
            return makeBolt({ x: side * (0.55 + this.random() * 0.35), y }, { x: -side * (0.2 + this.random() * 0.45), y: y + 0.6 + this.random() * 0.5 }, this.random, 1)[0];
        });
    }
    hit() {
        this.hasHit = true;
        const tip = this.world.worldToLocal(this.thor.hammerTip());
        this.tipZ = tip.z;
        this.mainBolt = makeBolt({ x: tip.x + (this.random() - 0.5) * 2.2, y: 9.5 }, tip, this.random, 6);
        this.makeAura();
        this.drawBolt();
        this.boltLight.position.set(tip.x, tip.y, tip.z + 0.8);
        this.sky.uniforms.hit.value.set(0.5 + (this.world.position.x + tip.x) / 30, 0.62);
        this.onHit(1);
    }
    /** Lightning often strikes the same path twice. The second flash takes a slightly different route. */
    restrike() {
        this.restruck = true;
        const tip = this.world.worldToLocal(this.thor.hammerTip());
        this.mainBolt = makeBolt({ x: tip.x + (this.random() - 0.5) * 1.4, y: 9.5 }, tip, this.random, 6);
        this.drawBolt();
    }
    frame(seconds, step) {
        const still = calm.matches;
        this.sky.uniforms.time.value = this.smoke.uniforms.time.value = still ? 0 : seconds;
        this.thor.look(this.lookX, this.lookY);
        if (!still) {
            this.moveRain(step);
            this.moveEmbers(seconds, step);
            this.untilNext -= step;
            if (this.untilNext <= 0) {
                this.strike();
                this.untilNext = 8 + this.random() * 5;
            }
            // Far-away flashes inside the clouds, soft and slow.
            this.untilFlash -= step;
            if (this.untilFlash <= 0) {
                this.flashAge = 0;
                this.untilFlash = 3 + this.random() * 5;
            }
            this.flashAge += step;
            this.sky.uniforms.ambient.value = Math.exp(-this.flashAge * 2.2) * Math.min(this.flashAge * 6, 1) * 0.35;
        }
        let up = 0;
        let power = 0;
        let crouch = 0;
        let shake = 0;
        if (this.age === null)
            this.rested += step;
        else {
            this.age += step;
            const t = this.age;
            const hitAt = WIND_UP + RAISE * 0.92;
            const after = t - hitAt;
            crouch = t < WIND_UP ? ease(t / WIND_UP) : Math.max(0, 1 - (t - WIND_UP) / 0.35);
            up = t < WIND_UP ? 0 : easeOutBack(clamp((t - WIND_UP) / RAISE));
            if (after > HOLD)
                up *= 1 - ease(clamp((after - HOLD) / LOWER));
            if (after >= 0 && !this.hasHit)
                this.hit();
            if (after >= 0.16 && !this.restruck && this.hasHit)
                this.restrike();
            // One smooth fade with only a faint ripple, which is safer for people sensitive to flashes.
            power = after >= 0 ? Math.exp(-after * 1.5) * (1 + 0.1 * Math.sin(after * 38)) : 0;
            shake = after >= 0 ? Math.exp(-after * 3.2) : 0;
            if (power > 0.15) {
                this.crawl -= step;
                if (this.crawl <= 0) {
                    this.crawl = 0.07;
                    this.makeAura();
                    this.drawBolt();
                }
            }
            if (after > HOLD + LOWER) {
                this.age = null;
                this.rested = 0;
                up = power = crouch = shake = 0;
            }
        }
        const glow = still ? power * 0.4 : power;
        this.thor.pose(still ? 0 : seconds, up, glow, crouch, still ? 0 : shake);
        this.sky.uniforms.flash.value = this.smoke.uniforms.flash.value = glow;
        this.boltLight.intensity = glow * 22;
        this.headLight.intensity = glow * 12;
        const tip = this.world.worldToLocal(this.thor.hammerTip());
        this.hammerLight.position.set(tip.x, tip.y + 0.5, tip.z + 0.7);
        this.hammerLight.intensity = 0.7 + glow * 9 + Math.sin(seconds * 2.4) * 0.12;
        this.core.material.opacity = Math.min(1, glow * 1.8);
        this.halo.material.opacity = glow * 0.5;
        this.core.visible = this.halo.visible = glow > 0.04;
        // A ring of light spreads over the rock when the bolt lands.
        const spread = this.age === null ? 0 : Math.max(0, this.age - (WIND_UP + RAISE * 0.92));
        const wave = this.hasHit && this.age !== null ? clamp(spread / 0.9) : 1;
        this.ring.scale.setScalar(0.3 + wave * 5);
        this.ring.material.opacity = this.age === null ? 0 : (1 - wave) * 0.8 * (this.hasHit ? 1 : 0);
        // Beacon on the tower blinks; trees sway in the wind.
        this.planeLight.color.setRGB(Math.sin(seconds * 2.2) > 0.5 ? 1 : 0.15, 0.05, 0.05);
        this.canopy.forEach((leaves, i) => {
            leaves.rotation.z = Math.sin(seconds * 0.6 + i * 2) * 0.025;
            leaves.position.y = 6.4 + Math.sin(seconds * 0.9 + i) * 0.05;
        });
        // Camera: low angle, drifts with the pointer, pushes in and shudders at the hit.
        const ease_ = Math.min(1, step * 3);
        this.lookX += (this.aimX - this.lookX) * ease_;
        this.lookY += (this.aimY - this.lookY) * ease_;
        this.push += ((glow > 0.05 ? 0.5 : 0) - this.push) * Math.min(1, step * 2);
        const { camera } = this.stage;
        const rumble = still ? 0 : shake * 0.06;
        camera.position.set(this.cam.x + this.lookX * 0.35 + (Math.random() - 0.5) * rumble, this.cam.y - this.lookY * 0.12 + Math.sin(seconds * 0.4) * 0.03 + (Math.random() - 0.5) * rumble, this.cam.z - this.push);
        camera.lookAt(this.cam.x, this.cam.look, 0);
    }
}
