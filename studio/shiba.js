import * as T from "./vendor/three.module.min.js";
import { bricks } from "./voxel.js";

const ginger = 0xda873e,
    honey = 0xe59a4e,
    rust = 0xb86934;
const cream = 0xffebc9,
    biscuit = 0xf6ce95,
    ink = 0x332825;

function part(parent, x, y, z) {
    const group = new T.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
}

export function makeShiba(parent) {
    // The chest rises from the floor, with the forepaws anchored under the chin.
    const chest = part(parent, 0, 0, 0);
    const coat = bricks(chest);
    coat.put(-1.8, 0.55, -1.1, 7.6, 1.1, 4.7, biscuit);
    coat.put(-1.95, 1.6, -1.1, 8.9, 1.5, 5.8, ginger);
    coat.put(-1.95, 2.8, -1.15, 8.4, 0.9, 5.3, ginger);
    coat.put(-1.8, 3.55, -1.2, 7.5, 0.6, 4.6, honey);
    coat.put(-1.7, 4.05, -1.25, 6.1, 0.4, 3.6, honey);
    coat.put(-4.25, 1.25, 1.15, 3.9, 2.3, 2.4, ginger);
    coat.put(-4.15, 2.75, 1.2, 3, 0.7, 1.9, honey);
    coat.put(-3.55, 0.6, 2.55, 3.6, 1.2, 1.1, biscuit);
    coat.put(-2.1, 0.5, 2.75, 1.5, 1, 1.3, cream);
    coat.put(1.55, 1, -0.1, 2.35, 1.9, 4.5, cream);
    coat.put(1.35, 2.6, -0.7, 3.4, 1.7, 4.9, honey);

    // Tail curls over the visible flank and ends with a tucked pale tip.
    coat.put(-6.25, 2.4, 0.1, 1.8, 2.6, 2, rust);
    coat.put(-6.85, 3.5, 0.8, 1.65, 2.5, 2.25, ginger);
    coat.put(-6.0, 4.85, 1.1, 2.35, 1.25, 2.35, honey);
    coat.put(-4.85, 5.5, 1.2, 2.95, 1.05, 2, honey);
    coat.put(-3.4, 4.85, 1.45, 1.85, 1.45, 2.25, honey);
    coat.put(-2.95, 3.8, 1.9, 1.55, 1.65, 2.1, biscuit);
    coat.put(-3.65, 3.1, 2.35, 2.35, 1.1, 1.8, cream);
    coat.put(-4.7, 3.65, 2.45, 1.1, 1.05, 1.2, cream);
    coat.end();

    const front = part(parent, 3.25, 0, 0.5);
    front.rotation.y = 0.48;
    const paws = bricks(front);
    for (const s of [-1, 1]) {
        const x = 1.6 * s,
            z = s < 0 ? 0.28 : 0;
        paws.put(x, 0.65, z + 1.1, 1.6, 1.3, 4.45, biscuit);
        paws.put(x, 0.58, z + 3.16, 1.76, 1.16, 1.9, cream);
        for (const offset of [-0.52, 0, 0.52]) {
            paws.put(x + offset, 0.39, z + 4.14, 0.47, 0.78, 0.5, cream);
        }
    }
    paws.end();

    // Smaller voxels on the face preserve the eyebrow dots and cream cheek markings.
    const head = part(front, 0, 3.25, 0);
    head.scale.setScalar(0.42);
    head.rotation.x = -0.21;
    const face = bricks(head);
    const profile = [
        [5, 3],
        [6, 4],
        [7, 5],
        [8, 5],
        [8, 5],
        [8, 5],
        [8, 5],
        [7, 5],
        [7, 4],
        [6, 4],
        [5, 3],
        [3, 2],
    ];
    for (const [row, [width, depth]] of profile.entries()) {
        const y = row - 5;
        // Join the whole crown and cheeks into runs. Internal cube faces
        // would otherwise leave a dark grid at subpixel sizes.
        const fur = y >= 1 ? honey : ginger;
        const core = width - 2;
        face.put(0, y, -0.5, core * 2 + 1, 1, depth * 2, y < -3 ? biscuit : fur);
        const center = y < -2 ? 0 : y < 0 ? 2 : core;
        if (center) face.put(0, y, depth, center * 2 + 1, 1, 1, honey);
        else face.put(0, y, depth, core * 2 + 1, 1, 1, cream);
        for (const side of [-1, 1]) {
            if (center && center < core)
                face.put((side * (center + core + 1)) / 2, y, depth, core - center, 1, 1, cream);
            for (let j = 1; j <= 2; j++) {
                const d = Math.max(1, depth - j);
                face.put(side * (core + j), y, 0, 1, 1, 2 * d + 1, y < 0 ? cream : fur);
            }
        }
    }
    const lids = part(head, 0, 0, 0);
    const shut = bricks(lids);
    const eyes = part(head, 0, 0, 0);
    const open = bricks(eyes);
    for (const s of [-1, 1]) {
        shut.put(s * 3.45, 0.1, 5.62, 2.4, 0.78, 0.4, ink);
        shut.put(s * 4.84, 0.48, 5.62, 0.74, 0.72, 0.4, ink);
        shut.put(s * 2.1, 0.48, 5.62, 0.7, 0.72, 0.4, ink);
        open.put(s * 3.58, 0.38, 5.63, 1.75, 2.15, 0.43, ink);
        open.put(s * 3.58 - 0.34, 0.93, 5.89, 0.64, 0.65, 0.1, cream);
        face.put(s * 3.15, 2.5, 5.6, 1.7, 1.2, 0.45, cream);
        face.put(s * 3.15, 3.23, 4.65, 1.38, 0.6, 0.48, cream);
    }
    face.put(0, -2.6, 5.25, 6.6, 3.1, 2.7, cream);
    face.put(0, -2.25, 6.85, 5.25, 2.75, 1.05, cream);
    face.put(0, -0.75, 6.12, 3.8, 1.05, 2.3, cream);
    face.put(0, -0.86, 7.45, 2.65, 1.45, 1.25, ink);
    face.put(0, -1.69, 7.65, 1.65, 0.6, 0.78, ink);
    face.put(-0.53, -0.1, 7.66, 0.9, 0.23, 0.66, 0x665348);
    face.put(0, -2.34, 7.4, 0.33, 1, 0.3, 0x825333);
    for (const s of [-1, 1]) {
        face.put(s * 0.73, -2.82, 7.4, 1.2, 0.35, 0.3, 0x825333);
        face.put(s * 1.29, -2.5, 7.4, 0.36, 0.35, 0.3, 0x825333);
    }
    face.end();
    open.end();
    shut.end();

    const ears = [-1, 1].map((s) => {
        const ear = part(head, 5 * s, 4, -0.7);
        const tufts = bricks(ear);
        for (let y = 0; y < 7; y++) {
            const width = 6 - Math.floor(y * 0.8);
            const x = s * (6 - width) * 0.33;
            tufts.put(x, y, 0, width, 1, 3.6 - y * 0.3, y === 6 ? rust : ginger);
            if (y > 0 && y < 6) {
                tufts.put(x, y, 1.9 - y * 0.15, width - 1.6, 1, 0.6, cream);
                if (y < 5) tufts.put(x, y, 2.24 - y * 0.15, width - 2.9, 1, 0.44, 0xdb906d);
            }
        }
        tufts.end();
        return ear;
    });

    return (time, sincePet = 10) => {
        const breath = Math.sin(time * 1.85);
        const alert = Math.sin(Math.PI * Math.min(sincePet / 1.75, 1)) ** 2;
        chest.scale.y = 1 + 0.016 * breath;
        head.position.y = 3.25 + 0.032 * breath + alert * 0.72;
        head.rotation.x = -0.21 - 0.24 * alert;
        eyes.visible = alert > 0.14 && Math.abs(sincePet - 1.19) > 0.052;
        lids.visible = !eyes.visible;
        head.rotation.z = -0.16 * alert;
        const twitch = Math.max(0, Math.cos(time * 0.67 - 3)) ** 95;
        ears[0].rotation.z = 0.09 + 0.17 * twitch;
        ears[1].rotation.z = -0.09 + alert * Math.sin(17 * sincePet) * 0.13;
    };
}
