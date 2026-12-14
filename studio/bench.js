import * as T from "./vendor/three.module.min.js";
import { bricks } from "./voxel.js";

const maple = 0xe4b47e,
    edge = 0xc38b58,
    walnut = 0x855936;
const shell = 0xfff6e1,
    trim = 0xcfcbbb,
    steel = 0x364955,
    inset = 0x223441;
const copper = 0xda7138,
    enamel = 0x427e76;
const matTop = 10.3;

function group(parent, x = 0, y = 0, z = 0) {
    const node = new T.Group();
    node.position.set(x, y, z);
    parent.add(node);
    return node;
}

function table(parent) {
    const { put, end } = bricks(parent);

    // Recessed apron, trestle on the left, inset tool drawers on the right.
    put(0, 9.35, 0, 24, 1.3, 16, maple);
    put(0, 8.5, 0, 23.6, 0.4, 15.6, edge);
    put(0, 7.8, 0, 21.8, 1, 13.2, walnut);
    for (const z of [-5.8, 5.8]) {
        put(-10, 4.35, z, 1.6, 7.9, 1.6, edge);
        put(-10, 0.3, z, 1.8, 0.6, 1.8, steel);
    }
    put(-10, 2, 0, 1.3, 1.1, 11.6, edge);
    put(-3, 2, -5.8, 14, 1.1, 1.3, edge);
    put(7.1, 0.55, 0, 6.5, 1.1, 12, steel);
    put(7.1, 4.2, -0.3, 7.6, 6.2, 12.6, edge);
    put(7.1, 4.2, 6.05, 7, 6.2, 0.1, walnut);
    for (const y of [2.2, 4.2, 6.2]) {
        put(7.1, y, 6.3, 6.8, 1.8, 0.55, maple);
        put(7.1, y + 0.25, 6.75, 2.6, 0.35, 0.4, steel);
    }

    // Two registration marks on the cutting mat and a tray of spare blocks.
    put(-4, 10.15, 2.8, 11.8, 0.3, 8, 0x285957);
    for (const x of [-6.25, -1.75]) {
        put(x, matTop + 0.01, 2.8, 3.5, 0.02, 3.5, 0x9dc2a8);
        put(x, matTop + 0.03, 2.8, 3.1, 0.02, 3.1, enamel);
    }
    put(-6, 10.3, -4.5, 9.5, 0.6, 4, walnut);
    for (const z of [-6.25, -2.75]) put(-6, 10.85, z, 9.5, 0.8, 0.5, edge);
    for (const x of [-10.5, -1.5]) put(x, 10.85, -4.5, 0.5, 0.8, 3, edge);
    for (const [x, color] of [
        [-8.8, trim],
        [-6, 0x668f9f],
        [-3.2, 0xd5a94f],
    ]) {
        put(x, 11.8, -4.5, 2.4, 2.4, 2.4, color);
    }

    // Controller, mounting plate and turntable.
    put(7.5, 10.45, 4.5, 6, 0.9, 3.4, steel);
    put(7.5, 11.1, 4.5, 5.8, 0.4, 3.2, trim);
    put(6.55, 11.35, 4.5, 2.9, 0.1, 2, inset);
    put(9.35, 11.55, 4.5, 1.1, 0.5, 1.1, copper);
    put(5.3, 10.45, -2.2, 6.8, 0.9, 6.8, steel);
    put(5.3, 11.5, -2.2, 5.2, 1.2, 5.2, shell);
    put(5.3, 12.35, -2.2, 4.4, 0.5, 4.4, inset);
    for (const x of [2.4, 8.2]) {
        for (const z of [-5.1, 0.7]) put(x, 10.97, z, 0.4, 0.14, 0.4, trim);
    }
    end();

    const display = bricks(parent);
    display.put(6.55, 11.42, 4.5, 2.35, 0.04, 1.4, 0x77cebd);
    return display.end(true);
}

function link(parent, length, width) {
    const part = bricks(parent);
    part.put(length / 2, 0, 0, length, width, width, shell);
    part.put(length / 2, -width / 2, 0, length - 2, 0.32, width - 0.38, trim);
    part.put(0, 0, 0, 2.7, 2.7, 3.1, steel);
    part.put(0, 0, 0, 1.95, 1.95, 3.35, trim);
    part.put(0, 0, 0, 1.05, 1.05, 3.55, copper);
    part.end();
}

export function makeBench(parent) {
    const screen = table(parent);
    const a = 7.35,
        b = 7.2,
        shoulderY = 13.6;
    const base = group(parent, 5.3, shoulderY, -2.2);
    const upper = group(base);
    const lower = group(upper, a);
    const wrist = group(lower, b);
    const hand = group(wrist);
    link(upper, a, 2.3);
    link(lower, b, 1.95);

    const fixture = bricks(hand);
    fixture.put(0, 0, 0, 2.1, 2, 2.1, steel);
    fixture.put(0, -1.3, 0, 4.7, 0.8, 1.9, shell);
    fixture.end();
    const jaws = [-1, 1].map((side) => {
        const jaw = group(hand);
        const finger = bricks(jaw);
        finger.put(0, -2.7, 0, 0.5, 2.1, 1.25, steel);
        finger.put(-side * 0.3, -3.35, 0, 0.2, 1.2, 1.35, inset);
        finger.end();
        return jaw;
    });
    const block = group(parent);
    const tile = bricks(block);
    tile.put(0, 0, 0, 2.4, 2.4, 2.4, 0xf08a42);
    tile.end();

    // A smooth out-and-back transfer. The cube stays put while the fingers open and close.
    const ease = (u) => {
        const s = Math.min(1, Math.max(0, u));
        return s * s * (3 - 2 * s);
    };
    function update(time, dusk) {
        const phase = time / 5.6 + 0.5;
        const t = phase % 1;
        const edgeTime = Math.min(t, 1 - t);
        const u = ease((t - 0.29) / 0.42);
        const x = -6.25 + 4.5 * (Math.floor(phase) % 2 ? 1 - u : u);
        const y = matTop + 0.04 + 1.2 + 3.9 * ease((edgeTime - 0.14) / 0.2);
        block.position.set(x, y, 2.8);
        const opening = 1.6 + 0.64 * (1 - ease((edgeTime - 0.03) / 0.09));
        jaws[0].position.x = -opening;
        jaws[1].position.x = opening;

        // Solve the elbow-up branch in the vertical plane through the wrist.
        const dx = x - base.position.x,
            dz = block.position.z - base.position.z;
        const reach = Math.hypot(dx, dz),
            rise = y + 3.35 - shoulderY;
        const elbow = -Math.acos((reach * reach + rise * rise - a * a - b * b) / (2 * a * b));
        const shoulder = Math.atan2(rise, reach) - Math.atan2(b * Math.sin(elbow), a + b * Math.cos(elbow));
        base.rotation.y = Math.atan2(-dz, dx);
        upper.rotation.z = shoulder;
        lower.rotation.z = elbow;
        wrist.rotation.z = -shoulder - elbow;
        hand.rotation.y = -base.rotation.y;
        screen.material.color.setScalar(0.72 + 0.28 * dusk);
    }
    update(0, 0);
    return update;
}
