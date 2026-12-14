import * as T from "./vendor/three.module.min.js";
import { bricks } from "./voxel.js";
import { random, white, orange, steel } from "./island.js";

function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
}
export function movingParts(scene) {
    const mill = group(scene, -20, 31, -17);
    const m = bricks(mill);
    m.put(0, 1.5, 0, 7, 4, 7, 0xb4a997);
    m.put(0, 4, 0, 5, 3, 5, 0xf6edda);
    m.put(0, 11, 0, 3, 13, 3, white);
    m.put(0, 19, 0, 2, 5, 2, white);
    m.put(0, 22, 0, 4, 3, 8, white);
    m.put(0, 22, -3.75, 3, 2, 1, 0xd9a253);
    m.put(0, 22, 4, 2, 2, 2, steel);
    m.end();
    const blades = group(mill, 0, 22, 5.2);
    for (let k = 0; k < 3; k++) {
        const arm = group(blades);
        arm.rotation.z = (k * 2 * Math.PI) / 3;
        const blade = bricks(arm);
        blade.put(0, 3, 0, 1.3, 6, 1.3, 0xc4d0cf);
        blade.put(0.5, 7, 0, 2.25, 7, 1.2, white);
        blade.put(0.95, 12, 0, 1.4, 5, 1.1, white);
        blade.put(0.95, 14.5, 0, 1.4, 1.1, 1.1, orange);
        blade.end();
    }
    const hub = bricks(blades);
    hub.put(0, 0, 0.4, 3.1, 3.2, 2.4, white);
    hub.end();

    const yaw = group(scene, 24, 26.1, -14);
    yaw.scale.setScalar(0.39);
    const upper = group(yaw),
        lower = group(upper, 0, 6),
        hand = group(lower, 0, 7);
    for (const [piece, len] of [
        [upper, 6],
        [lower, 7],
    ]) {
        const joint = bricks(piece);
        joint.put(0, len / 2, 0, 2.28, len, 2.35, white);
        joint.put(0, 0, 0, 3, 3, 3.4, steel);
        joint.put(0, 0, 0, 2, 2, 3.7, orange);
        joint.put(-0.77, len * 0.6, 0, 0.98, 1, 2.5, 0x859a9f);
        joint.end();
    }
    const gripper = bricks(hand);
    gripper.put(0, 0, 0, 2.35, 2, 2.35, steel);
    gripper.put(0, -1.2, 0, 3.5, 1, 2, white);
    for (const s of [-1, 1]) gripper.put(1.54 * s, -2.6, 0, 0.55, 2.6, 1, steel);
    gripper.put(0, -3.25, 0, 2.3, 2.3, 2.3, orange);
    gripper.end();
    const warm = bricks(scene);
    for (const x of [7, 10, 18, 19, 21, 22, 24]) {
        warm.put(x + 0.5, 26, 4.025, 0.88, 6, 0.05, 0xffcf86);
    }
    for (const z of [-7, -6, -5, -3, -2, -1, 0]) {
        warm.put(27.025, 26, z + 0.5, 0.05, 6, 0.93, 0xffd490);
    }
    for (const x of [4, 5, 7, 8, 9, 11, 12, 13, 16, 18, 19, 21, 22]) {
        warm.put(x + 0.5, 26, -22.025, 0.9, 5, 0.05, 0xffcd7f);
    }
    for (const [x, y, z] of [
        [12, 8, 22],
        [5, 2, 38],
        [-18, 21, 4],
    ]) {
        warm.put(x + 0.5, y + 3.5, z + 0.5, 1.12, 1.05, 1.12, 0xffe59a);
    }
    const windows = warm.end(true);
    windows.castShadow = false;
    windows.material.transparent = true;
    const birds = [];
    for (let i = 0; i < 4; i++) {
        const g = group(scene);
        const b = bricks(g);
        b.put(0, 0, 0, 0.95, 0.7, 2.7, white);
        b.put(0, 0.3, -1.39, 0.86, 0.8, 0.89, white);
        b.put(0, 0.26, -2, 0.5, 0.38, 0.61, orange);
        b.end();
        const wings = [];
        for (const s of [-1, 1]) {
            const wing = group(g);
            const w = bricks(wing);
            w.put(1.43 * s, 0.18, 0, 2.2, 0.56, 1.32, white);
            w.put(2.79 * s, 0.36, 0.41, 1.05, 0.52, 0.94, steel);
            w.end();
            wings.push(wing);
        }
        birds.push({ g, wings });
    }
    const flecks = Array.from({ length: 128 }, () => [
        random() * 98 - 49,
        random() * 90 - 45,
        random() * 6.28,
    ]).filter(([x, z]) => Math.hypot(x + 4, (z + 6) * 1.2) > 41 || (z > 21 && Math.abs(x + 8) < 8));
    const falls = [];
    for (const [x, z, high, h] of [
        [-11, -8, 27, 8],
        [-8, 9, 19, 10],
        [-10, 16, 9, 9],
    ]) {
        for (let i = 0; i < 12; i++) falls.push([x + random() * 6 - 2.5, z + 0.13, high, h, random()]);
    }
    const sparks = new T.InstancedMesh(
        new T.BoxGeometry(),
        new T.MeshBasicMaterial({ color: 0xf1fffa }),
        flecks.length + falls.length,
    );
    sparks.frustumCulled = false;
    scene.add(sparks);
    const mat = new T.Matrix4();
    return (t, dusk) => {
        windows.visible = dusk > 0.01;
        windows.material.opacity = dusk * 0.9;
        blades.rotation.z = 0.28 - t * 0.33;
        yaw.rotation.y = -1.43 - 0.28 * Math.sin(t * 0.78);
        upper.rotation.z = 0.12 - 0.36 * Math.sin(t * 0.88);
        lower.rotation.z = -1.74 + 0.28 * Math.cos(t * 0.84) - upper.rotation.z;
        hand.rotation.z = -lower.rotation.z - upper.rotation.z;
        birds.forEach(({ g, wings }, i) => {
            const angle = t * 0.088 + 0.151 * i + 2.27,
                dist = 44 + [0, 4, 2, 8][i];
            g.position.set(
                Math.cos(angle) * dist,
                31 + [0, 4, 6, 9][i] + 2 * Math.sin(t + i),
                Math.sin(angle) * dist,
            );
            g.rotation.y = -angle + Math.PI;
            wings[0].rotation.z = -0.17 - 0.42 * Math.sin(t * 3 + i);
            wings[1].rotation.z = -wings[0].rotation.z;
        });
        let n = 0;
        for (const [x, z, f] of flecks) {
            const w = Math.max(0, Math.sin(f + t * 0.86)) ** 3;
            sparks.setMatrixAt(
                n++,
                mat.makeScale(w * 2.65, 0.055, w * 0.43).setPosition(x + 0.65 * Math.cos(f + t), 0.025, z),
            );
        }
        for (const [x, z, high, h, f] of falls) {
            const k = (f + t * 1.15) % 1;
            sparks.setMatrixAt(n++, mat.makeScale(0.28, 0.98, 0.26).setPosition(x, high - 0.35 - k * h, z));
        }
        sparks.instanceMatrix.needsUpdate = true;
    };
}
