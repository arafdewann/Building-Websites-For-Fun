/**
 * Thor, built from simple shapes.
 *
 * This is the Thor of the old Norse stories: a big man with a red beard, iron gloves and
 * the belt that doubles his strength. The hammer has the shape of the small silver
 * hammers that people wore in the Viking age.
 */
import { CapsuleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, IcosahedronGeometry, LatheGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3, } from "https://unpkg.com/three@0.160.0/build/three.module.js";
const paint = (color, roughness = 0.85, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
const skin = paint("#c98d6b");
const wool = paint("#1c1e25", 0.9);
const trousers = paint("#2a201a");
const leather = paint("#5a3a22", 0.7);
const fur = paint("#7a5d3e", 1);
const cloth = paint("#1f3d2b", 0.95);
const iron = paint("#b3b9c2", 0.38, 0.85);
const glove = paint("#25272d", 0.55, 0.5);
const gold = paint("#e0a93a", 0.3, 0.9);
const beardRed = paint("#a8401a", 0.95);
function part(geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    return mesh;
}
/** A thick strand of hair or beard along a few points. */
function strand(points, thick, material) {
    const group = new Group();
    points.forEach(([x, y, z], i) => {
        const size = thick * (1 - (i / points.length) * 0.45);
        const bead = part(new SphereGeometry(size, 10, 8), material, x, y, z);
        bead.scale.y = 1.35;
        group.add(bead);
    });
    return group;
}
function makeHammer() {
    const hammer = new Group();
    // The handle points down (-y), because the arm is built hanging down.
    hammer.add(part(new CylinderGeometry(0.05, 0.06, 0.62, 12), leather, 0, -0.2, 0));
    hammer.add(part(new SphereGeometry(0.085, 12, 10), gold, 0, 0.13, 0));
    const outline = new Shape();
    outline.moveTo(-0.13, 0);
    outline.lineTo(-0.42, -0.07);
    outline.lineTo(-0.46, -0.27);
    outline.lineTo(-0.16, -0.36);
    outline.lineTo(0, -0.47);
    outline.lineTo(0.16, -0.36);
    outline.lineTo(0.46, -0.27);
    outline.lineTo(0.42, -0.07);
    outline.lineTo(0.13, 0);
    outline.closePath();
    const head = new ExtrudeGeometry(outline, { depth: 0.2, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 });
    hammer.add(part(head, iron, 0, -0.44, -0.1));
    const glow = new MeshStandardMaterial({ color: "#c99a3c", emissive: "#ffb23a", emissiveIntensity: 0.6, roughness: 0.35, metalness: 0.8 });
    for (const side of [-1, 1]) {
        for (const x of [-0.24, 0, 0.24]) {
            const ring = part(new TorusGeometry(x ? 0.055 : 0.08, 0.014, 8, 20), glow, x, -0.62, side * 0.13);
            hammer.add(ring);
        }
    }
    return { hammer, tip: new Vector3(0, -0.9, 0), glow };
}
function makeArm(side) {
    const arm = new Group();
    arm.position.set(side * 0.58, 1.98, 0);
    arm.add(part(new SphereGeometry(0.21, 16, 12), wool));
    arm.add(part(new CapsuleGeometry(0.145, 0.32, 6, 14), wool, 0, -0.27, 0));
    const elbow = new Group();
    elbow.position.y = -0.5;
    elbow.add(part(new CapsuleGeometry(0.118, 0.26, 6, 14), skin, 0, -0.18, 0));
    elbow.add(part(new CylinderGeometry(0.15, 0.12, 0.26, 14), glove, 0, -0.25, 0));
    elbow.add(part(new TorusGeometry(0.15, 0.018, 8, 20).rotateX(Math.PI / 2), gold, 0, -0.13, 0));
    const hand = new Group();
    hand.position.y = -0.47;
    hand.add(part(new SphereGeometry(0.15, 14, 12), glove));
    elbow.add(hand);
    arm.add(elbow);
    arm.userData.elbow = elbow;
    return { arm, hand };
}
function makeHead(eyes) {
    const head = new Group();
    head.position.set(0, 2.42, 0.03);
    const face = part(new SphereGeometry(0.29, 24, 20), skin);
    face.scale.set(0.95, 1.08, 0.98);
    head.add(face);
    head.add(part(new ConeGeometry(0.052, 0.15, 10).rotateX(-0.35), skin, 0, 0, 0.3));
    for (const side of [-1, 1]) {
        head.add(part(new SphereGeometry(0.038, 12, 10), eyes, side * 0.105, 0.055, 0.262));
        const brow = part(new CapsuleGeometry(0.026, 0.1, 4, 8).rotateZ(Math.PI / 2), beardRed, side * 0.11, 0.125, 0.275);
        brow.rotation.z = side * 0.28;
        head.add(brow);
        // Moustache, side of the beard, and one braid with a gold ring.
        const lip = part(new CapsuleGeometry(0.045, 0.12, 4, 10).rotateZ(Math.PI / 2), beardRed, side * 0.075, -0.09, 0.275);
        lip.rotation.z = -side * 0.35;
        head.add(lip);
        head.add(strand([[side * 0.27, 0.02, 0.06], [side * 0.27, -0.09, 0.1], [side * 0.22, -0.19, 0.16]], 0.095, beardRed));
        head.add(strand([[side * 0.12, -0.38, 0.27], [side * 0.13, -0.48, 0.28], [side * 0.13, -0.57, 0.28], [side * 0.13, -0.65, 0.27]], 0.07, beardRed));
        head.add(part(new TorusGeometry(0.055, 0.02, 8, 14).rotateX(Math.PI / 2), gold, side * 0.13, -0.6, 0.28));
        // Long hair down to the shoulders.
        head.add(strand([[side * 0.2, 0.19, -0.05], [side * 0.29, 0.06, -0.08], [side * 0.32, -0.1, -0.09], [side * 0.33, -0.26, -0.07], [side * 0.34, -0.4, -0.03]], 0.13, beardRed));
    }
    const beard = part(new SphereGeometry(0.235, 18, 14), beardRed, 0, -0.235, 0.12);
    beard.scale.set(1, 1.05, 0.82);
    head.add(beard);
    head.add(part(new ConeGeometry(0.17, 0.42, 14).rotateX(Math.PI - 0.12), beardRed, 0, -0.46, 0.18));
    const hair = part(new SphereGeometry(0.325, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), beardRed, 0, 0.03, -0.045);
    hair.rotation.x = -0.35;
    head.add(hair);
    head.add(strand([[0, 0.1, -0.2], [0, -0.1, -0.24], [0, -0.3, -0.24]], 0.22, beardRed));
    // A plain leather band keeps the hair out of his face.
    head.add(part(new TorusGeometry(0.3, 0.022, 8, 30).rotateX(Math.PI / 2 - 0.12), leather, 0, 0.2, -0.015));
    return head;
}
function makeCloak() {
    const geometry = new PlaneGeometry(1.5, 2, 16, 16);
    const position = geometry.getAttribute("position");
    for (let i = 0; i < position.count; i += 1) {
        const x = position.getX(i);
        const down = (1 - position.getY(i)) / 2; // 0 at the shoulders, 1 at the bottom
        const wide = 0.72 + down * 0.5;
        position.setX(i, x * wide);
        position.setZ(i, -0.3 - down * 0.3 + Math.abs(x) * (0.35 - down * 0.2) + Math.sin(x * 11) * 0.045 * down);
    }
    geometry.computeVertexNormals();
    const material = cloth.clone();
    material.side = DoubleSide;
    return { cloak: part(geometry, material, 0, 1.12, 0), still: Float32Array.from(position.array) };
}
export class Thor {
    constructor() {
        this.body = new Group();
        this.eyes = new MeshStandardMaterial({ color: "#fff1c8", emissive: "#ffb23a", emissiveIntensity: 1.4, roughness: 0.3 });
        this.right = makeArm(-1);
        this.left = makeArm(1);
        this.hammer = makeHammer();
        this.cape = makeCloak();
        this.chest = new Group();
        this.lookX = 0;
        this.lookY = 0;
        for (const side of [-1, 1]) {
            this.body.add(part(new CapsuleGeometry(0.165, 0.42, 6, 14), trousers, side * 0.23, 0.55, 0));
            this.body.add(part(new CylinderGeometry(0.17, 0.19, 0.4, 14), leather, side * 0.25, 0.22, 0));
            const boot = part(new SphereGeometry(0.2, 14, 10), leather, side * 0.27, 0.09, 0.09);
            boot.scale.set(0.85, 0.55, 1.35);
            this.body.add(boot, part(new TorusGeometry(0.175, 0.055, 8, 18).rotateX(Math.PI / 2), fur, side * 0.25, 0.43, 0));
        }
        // Tunic: a profile turned around, like clay on a wheel.
        const profile = [[0.5, 0], [0.47, 0.25], [0.4, 0.5], [0.44, 0.75], [0.54, 1.02], [0.5, 1.2], [0.3, 1.32], [0.12, 1.36]];
        const tunic = part(new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), 28), wool, 0, 0.8, 0);
        tunic.scale.z = 0.72;
        const hem = part(new TorusGeometry(0.495, 0.03, 8, 32).rotateX(Math.PI / 2), gold, 0, 0.82, 0);
        hem.scale.z = 0.72;
        const belt = part(new TorusGeometry(0.4, 0.07, 10, 32).rotateX(Math.PI / 2), leather, 0, 1.29, 0);
        belt.scale.z = 0.76;
        const buckle = part(new CylinderGeometry(0.11, 0.11, 0.06, 6).rotateX(Math.PI / 2), gold, 0, 1.29, 0.36);
        this.chest.add(tunic, hem, belt, buckle, this.cape.cloak);
        // Fur around the shoulders. Each tuft is turned a little differently.
        for (let i = 0; i < 26; i += 1) {
            const angle = (i / 26) * Math.PI * 2;
            const front = Math.max(0, Math.sin(angle));
            const tuft = part(new IcosahedronGeometry(0.15 + (i % 3) * 0.022, 0), fur, Math.cos(angle) * 0.52, 2.06 - front * 0.12 + (i % 2) * 0.03, Math.sin(angle) * 0.34 - 0.03);
            tuft.rotation.set(i * 1.7, i * 2.3, i);
            this.chest.add(tuft);
        }
        this.head = makeHead(this.eyes);
        this.right.hand.add(this.hammer.hammer);
        this.chest.add(this.head, this.right.arm, this.left.arm);
        this.body.add(this.chest);
        this.pose(0, 0, 0);
    }
    /** The point where the lightning hits. */
    hammerTip() {
        this.body.updateWorldMatrix(true, true);
        return this.hammer.hammer.localToWorld(this.hammer.tip.clone());
    }
    /** Where he looks, from -1 to 1 on both sides of the box. */
    look(x, y) {
        this.lookX = x;
        this.lookY = y;
    }
    /**
     * up: 0 hammer down, 1 hammer up (a little more means a small overshoot).
     * power: how much lightning is in him, 0 to 1.
     * crouch: 0 to 1, the dip before the lift. shake: how hard he trembles after the hit.
     */
    pose(seconds, up, power, crouch = 0, shake = 0) {
        const breath = Math.sin(seconds * 1.6);
        const lift = Math.min(Math.max(up, 0), 1);
        this.body.position.y = -crouch * 0.14 + Math.sin(seconds * 40) * shake * 0.012;
        this.body.rotation.z = Math.sin(seconds * 0.7) * 0.012 + Math.sin(seconds * 47) * shake * 0.01;
        this.chest.position.set(Math.sin(seconds * 0.9) * 0.012, breath * 0.012, 0);
        this.chest.rotation.x = crouch * 0.16 - lift * 0.12;
        const watch = 1 - lift * 0.8;
        this.head.rotation.set(-lift * 0.34 - this.lookY * 0.18 * watch, this.lookX * 0.4 * watch - lift * 0.1 + Math.sin(seconds * 0.5) * 0.06 * (1 - lift), Math.sin(seconds * 1.3) * 0.015);
        const { arm } = this.right;
        arm.rotation.z = -0.32 - up * 2.5 - breath * 0.015 + crouch * 0.18;
        arm.rotation.x = -0.12 * (1 - lift) - crouch * 0.25;
        arm.userData.elbow.rotation.set(-0.35 * (1 - lift), 0, -0.12 * lift);
        this.left.arm.rotation.set(-0.1 - crouch * 0.2, 0, 0.42 + lift * 0.18 + breath * 0.015 + shake * Math.sin(seconds * 38) * 0.03);
        this.left.arm.userData.elbow.rotation.set(-0.35 - lift * 0.5, 0, -0.3);
        this.eyes.emissiveIntensity = 1.4 + power * 5 + Math.sin(seconds * 3.1) * 0.25;
        this.hammer.glow.emissiveIntensity = 0.6 + power * 6 + Math.sin(seconds * 2.4) * 0.15;
        const gust = (Math.sin(seconds * 0.45) * 0.5 + 0.5) * Math.max(0, Math.sin(seconds * 0.9));
        this.flapCloak(seconds, 0.7 + power + gust * 0.6);
    }
    flapCloak(seconds, wind) {
        const position = this.cape.cloak.geometry.getAttribute("position");
        const { still } = this.cape;
        for (let i = 0; i < position.count; i += 1) {
            const x = still[i * 3];
            const down = (1 - still[i * 3 + 1]) / 2;
            const wave = Math.sin(seconds * 2.3 + down * 4 + x * 2) * 0.09 * down * wind;
            position.setX(i, x + down * down * 0.32 * wind + wave * 0.6);
            position.setZ(i, still[i * 3 + 2] + wave);
        }
        position.needsUpdate = true;
        this.cape.cloak.geometry.computeVertexNormals();
    }
}
