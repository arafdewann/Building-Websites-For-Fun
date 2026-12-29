/** The storm: sky, rain, cliff, lightning and Thor. */
import { AdditiveBlending, BufferGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, HemisphereLight, IcosahedronGeometry, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, ShaderMaterial, Vector2, } from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { Stage } from "./stage.js";
import { makeBolt, ribbon, seeded } from "./bolt.js";
import { Thor } from "./thor.js";
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const RAISE = 0.7; // seconds to lift the hammer
const HOLD = 1.5; // seconds the hammer stays up after the hit
const PAUSE = 2.2; // at least this long between strikes, so the page never flickers
const RAIN = 0; // no rain in the forest
const skyShader = {
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
    varying vec2 vUv;
    uniform float time, flash;
    uniform vec2 hit;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float clouds(vec2 p) {
      float sum = 0.0, size = 0.5;
      for (int i = 0; i < 5; i++) { sum += noise(p) * size; p = p * 2.03 + 11.7; size *= 0.5; }
      return sum;
    }
    void main() {
      vec2 uv = vUv;
      float haze = clouds(vec2(uv.x * 3.0 + time * 0.012, uv.y * 2.0 - time * 0.006));
      // Near black with a green tint, close to the page background, so nothing looks pasted on.
      vec3 col = mix(vec3(0.022, 0.032, 0.028), vec3(0.008, 0.010, 0.012), smoothstep(0.0, 1.0, uv.y));
      for (int layer = 0; layer < 3; layer++) {
        float f = float(layer);
        float x = uv.x * (7.0 + f * 6.0) + f * 3.7;
        float id = floor(x);
        float r = hash(vec2(id, f));
        float width = (0.1 + r * 0.1) * (1.0 - f * 0.25);
        float trunk = 1.0 - smoothstep(width * 0.6, width, abs(x - (id + 0.25 + r * 0.5)));
        trunk *= step(0.35, hash(vec2(id * 1.7, f + 5.0)));
        vec3 bark = mix(vec3(0.004, 0.005, 0.005), vec3(0.018, 0.026, 0.022), f / 2.0);
        col = mix(col, bark, trunk * (0.92 - f * 0.12));
        col += vec3(0.02, 0.03, 0.026) * haze * (1.0 - trunk) * 0.4; // fog between the rows of trees
      }
      float near = exp(-distance(uv * vec2(1.6, 1.0), hit * vec2(1.6, 1.0)) * 3.0);
      col += vec3(0.95, 0.62, 0.14) * flash * near * (0.35 + haze);
      col += vec3(0.16, 0.10, 0.02) * (1.0 - smoothstep(0.0, 0.35, uv.y)) * 0.3 * (0.5 + haze);
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
};
const smokeShader = {
    vertexShader: skyShader.vertexShader,
    fragmentShader: `
    varying vec2 vUv;
    uniform float time, flash;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
      vec2 p = vUv * vec2(6.0, 2.2);
      float n = noise(p + vec2(time * 0.08, 0.0)) * 0.6 + noise(p * 2.1 - vec2(time * 0.05, time * 0.03)) * 0.4;
      float fade = smoothstep(0.0, 0.25, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x)) * smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
      float a = smoothstep(0.3, 0.85, n) * fade * (0.28 + flash * 0.5);
      gl_FragColor = vec4(vec3(0.95, 0.68, 0.16) * a, a);
      #include <colorspace_fragment>
    }`,
};
export class Storm {
    constructor(box, onHit) {
        this.onHit = onHit;
        this.thor = new Thor();
        this.world = new Group();
        this.sky = new ShaderMaterial({ ...skyShader, uniforms: { time: { value: 0 }, flash: { value: 0 }, hit: { value: new Vector2(0.5, 0.9) } }, depthWrite: false });
        this.boltLight = new PointLight("#ffb84a", 0, 14, 1.4);
        this.core = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ color: "#fff6d6", transparent: true, side: DoubleSide, depthWrite: false }));
        this.halo = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ color: "#ffae1a", transparent: true, side: DoubleSide, depthWrite: false, blending: AdditiveBlending }));
        this.smoke = new ShaderMaterial({ ...smokeShader, uniforms: { time: { value: 0 }, flash: { value: 0 } }, transparent: true, depthWrite: false, blending: AdditiveBlending });
        this.random = seeded(Date.now());
        /** Seconds since the strike was called, or null when nothing is happening. */
        this.age = null;
        this.hasHit = false;
        this.aura = [];
        this.rested = PAUSE;
        this.untilNext = 1.2;
        this.stage = new Stage(box, (seconds, step) => this.frame(seconds, step), (aspect) => this.fit(aspect));
        const { scene } = this.stage;
        const sky = new Mesh(new PlaneGeometry(46, 26), this.sky);
        sky.position.set(0, 4, -14);
        sky.renderOrder = -1;
        const edge = new DirectionalLight("#ffb347", 1.5); // warm light from behind shows his outline
        edge.position.set(-4, 5, -4);
        const front = new DirectionalLight("#ffe2b0", 1.3);
        front.position.set(3, 3, 6);
        this.boltLight.position.set(0, 4, 1.5);
        this.world.add(this.thor.body, this.makeCliff(), this.boltLight, this.core, this.halo);
        for (const [x, z, size] of [[0, 1.1, 1], [-0.4, 0.2, 1.3]]) {
            const cloud = new Mesh(new PlaneGeometry(7 * size, 2.2 * size), this.smoke);
            cloud.position.set(x, -0.4, z);
            cloud.renderOrder = 2;
            this.world.add(cloud);
        }
        this.core.visible = this.halo.visible = false;
        this.halo.frustumCulled = this.core.frustumCulled = false;
        this.thor.body.rotation.y = 0.18;
        [this.rain, this.speeds] = this.makeRain();
        scene.add(sky, new HemisphereLight("#33463c", "#0c0c0a", 0.8), edge, front, this.world, this.rain);
        this.stage.start();
    }
    /** Thor lifts the hammer and the sky answers. */
    strike() {
        if (this.age !== null || this.rested < PAUSE)
            return;
        this.age = 0;
        this.hasHit = false;
    }
    fit(aspect) {
        const { camera } = this.stage;
        const wide = aspect > 1.15;
        // Wide screen: Thor on the right, words on the left. Phone: Thor in the middle.
        this.world.position.x = wide ? Math.min(aspect * 1.3, 2.7) : 0;
        camera.position.set(0, 1.7, 10.4);
        camera.lookAt(0, wide ? 2.3 : 2.35, 0);
    }
    makeCliff() {
        const cliff = new Group();
        const random = seeded(12);
        const stone = new MeshStandardMaterial({ color: "#1d211e", roughness: 0.95, flatShading: true });
        const rocks = [[0, -1.02, 0, 1.05], [-1.15, -1.35, 0.1, 0.95], [1.2, -1.45, -0.1, 1], [-2.1, -1.95, -0.3, 1.1], [2.2, -2, -0.4, 1.1], [0.4, -1.9, 0.7, 1.1]];
        for (const [x, y, z, size] of rocks) {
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
        }
        return cliff;
    }
    makeRain() {
        const points = new Float32Array(RAIN * 6);
        const speeds = new Float32Array(RAIN);
        for (let i = 0; i < RAIN; i += 1) {
            const x = (this.random() - 0.5) * 16;
            const y = this.random() * 11 - 3;
            const z = this.random() * 7 - 4;
            const length = 0.16 + this.random() * 0.2;
            points.set([x, y, z, x + length * 0.18, y + length, z], i * 6);
            speeds[i] = 9 + this.random() * 6;
        }
        const geometry = new BufferGeometry();
        geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
        const lines = new LineSegments(geometry, new LineBasicMaterial({ color: "#a9bddb", transparent: true, opacity: 0.26 }));
        lines.frustumCulled = false;
        return [lines, speeds];
    }
    moveRain(step) {
        const position = this.rain.geometry.getAttribute("position");
        for (let i = 0; i < RAIN; i += 1) {
            let drop = this.speeds[i] * step;
            if (position.getY(i * 2) < -3)
                drop -= 11;
            for (const end of [i * 2, i * 2 + 1]) {
                position.setY(end, position.getY(end) - drop);
                position.setX(end, position.getX(end) - drop * 0.18);
            }
        }
        position.needsUpdate = true;
    }
    hit() {
        this.hasHit = true;
        const tip = this.world.worldToLocal(this.thor.hammerTip());
        const from = { x: tip.x + (this.random() - 0.5) * 2.6, y: 7.4 };
        const bolt = makeBolt(from, tip, this.random);
        // Short golden arcs that wrap around his body.
        this.aura = Array.from({ length: 6 }, (_, i) => {
            const side = i % 2 ? 1 : -1;
            const y = 0.5 + i * 0.55;
            return makeBolt({ x: side * (0.55 + this.random() * 0.3), y }, { x: -side * (0.25 + this.random() * 0.4), y: y + 0.7 + this.random() * 0.4 }, this.random, 1)[0];
        });
        for (const [mesh, thickness] of [[this.core, 0.05], [this.halo, 0.17]]) {
            const around = this.aura.flatMap((branch, i) => ribbon(branch, thickness * 0.8, i % 2 ? 0.7 : -0.7));
            const corners = [...bolt.flatMap((branch) => ribbon(branch, thickness, tip.z)), ...around];
            mesh.geometry.dispose();
            mesh.geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(corners, 3));
            mesh.visible = true;
        }
        this.boltLight.position.set(tip.x, tip.y, tip.z + 0.8);
        this.sky.uniforms.hit.value.set(0.5 + (this.world.position.x + tip.x) / 30, 0.62);
        this.onHit(1);
    }
    frame(seconds, step) {
        this.sky.uniforms.time.value = this.smoke.uniforms.time.value = calm.matches ? 0 : seconds;
        if (!calm.matches) {
            this.moveRain(step);
            this.untilNext -= step;
            if (this.untilNext <= 0) {
                this.strike();
                this.untilNext = 7 + this.random() * 5;
            }
        }
        let raise = 0;
        let power = 0;
        if (this.age === null)
            this.rested += step;
        else {
            this.age += step;
            const after = this.age - RAISE - 0.15;
            if (after >= 0 && !this.hasHit)
                this.hit();
            raise = Math.min(this.age / RAISE, 1);
            if (after > HOLD)
                raise = 1 - (after - HOLD) / RAISE;
            // One smooth fade instead of a flicker, which is safer for people sensitive to flashes.
            power = after >= 0 ? Math.exp(-after * 2.1) : 0;
            if (after > HOLD + RAISE) {
                this.age = null;
                this.rested = 0;
                raise = power = 0;
            }
        }
        const glow = calm.matches ? power * 0.4 : power;
        this.thor.pose(calm.matches ? 0 : seconds, raise, power);
        this.sky.uniforms.flash.value = this.smoke.uniforms.flash.value = glow;
        this.boltLight.intensity = glow * 20;
        this.core.material.opacity = Math.min(1, power * 1.8);
        this.halo.material.opacity = power * 0.42;
        this.core.visible = this.halo.visible = power > 0.04;
    }
}
