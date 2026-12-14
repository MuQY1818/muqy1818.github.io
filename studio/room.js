import * as T from "./vendor/three.module.min.js";
import { grid, bricks } from "./voxel.js";
import { makeBench } from "./bench.js";
import { makeShiba } from "./shiba.js";

const cream = 0xf5e6ca,
    pine = 0xe0af78,
    honey = 0xc48954,
    oak = 0x97613d,
    wine = 0x96513c,
    walnut = 0x754b36,
    iron = 0x34464b,
    sea = 0x467778,
    mint = 0x8ba99b,
    ivory = 0xfff6de,
    brass = 0xd8a252,
    paper = 0xefdfbc;
const covers = [0x325462, 0xcb754c, 0xab573e, 0xc3c4a5, 0x77948a, 0xe5bd84, 0x41655f, 0xc8d4c4];

function at(parent, x, y, z) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
}

function architecture({ box, cell, disk }) {
    // Cherry end grain, contrasting skirt and staggered ash planks.
    box(-44, -5, -34, 88, 2, 68, walnut);
    box(-45, -4, -35, 90, 2, 70, oak);
    box(-45, -2, -35, 90, 2, 70, honey);
    for (let z = -34; z < 34; z += 4) {
        for (let x = -44 - ((((z + 34) / 4) * 9) % 19); x < 44; x += 20) {
            const from = Math.max(x, -44),
                to = Math.min(x + 20, 44);
            const color = [0xe0b37e, 0xdba877, 0xe4b580, 0xe3b17b, 0xd69f6a][Math.abs(x + z * 3) % 5];
            box(from, -1, z, to - from, 1, 4, color);
            if (to - from > 11) cell(from + 5, -1, z + 1, 0xd5a375);
        }
    }
    // Back and west walls. Openings let sunlight actually pass through the frames.
    box(-44, 0, -34, 88, 40, 2, cream);
    box(-44, 0, -34, 2, 40, 68, 0xecdfc1);
    box(-44, 0, -34, 88, 10, 2, 0x76938b);
    box(-44, 0, -34, 2, 10, 68, 0x789189);
    for (const y of [0, 10, 38]) {
        box(-44, y, -34, 88, 2, 3, y === 10 ? honey : oak);
        box(-44, y, -34, 3, 2, 68, y === 10 ? honey : oak);
    }
    for (const [x, z] of [
        [-44, -34],
        [-44, 31],
        [41, -34],
    ])
        box(x, 0, z, 3, 40, 3, oak);
    box(-45, 40, -35, 90, 1, 4, pine);
    box(-45, 40, -31, 4, 1, 66, pine);
    box(-26, 14, -34, 39, 22, 2, 0);
    box(-44, 13, 1, 2, 23, 27, 0);
    for (const x of [-27, -14, 0, 13]) box(x, 14, -34, 1, 22, 3, honey);
    for (const z of [0, 10, 19, 28]) box(-44, 13, z, 3, 23, 1, honey);
    for (const y of [13, 29, 36]) box(-27, y, -34, 41, 1, 3, honey);
    for (const y of [12, 29, 36]) box(-44, y, 0, 3, 1, 29, honey);
    box(-28, 13, -34, 43, 1, 6, pine);
    box(-44, 12, -1, 6, 1, 31, pine);
    // Long cushioned window seat with storage and loose pillows.
    box(-41, 0, 3, 11, 6, 25, honey);
    box(-41, 5, 2, 12, 1, 27, pine);
    for (let z = 3; z <= 20; z += 8) {
        box(-30, 1, z + 1, 1, 4, 7, 0xe1ae73);
        box(-29, 3, z + 3, 1, 1, 3, oak);
    }
    box(-41, 6, 3, 11, 2, 25, 0x849f8f);
    box(-40, 8, 4, 9, 1, 23, 0xadc1a5);
    box(-40, 9, 6, 3, 5, 6, cream);
    box(-39, 14, 7, 2, 1, 4, ivory);
    box(-40, 9, 20, 3, 5, 5, 0xd48156);
    box(-37, 10, 21, 1, 3, 3, 0xf0b06b);
    box(-41, 9, 14, 11, 1, 5, 0x487879);
    box(-31, 5, 14, 2, 5, 5, 0x497079);
    box(-29, 6, 14, 1, 1, 5, 0xddc694);
    // Bookcase against the west wall.
    box(-41, 0, -29, 7, 29, 25, walnut);
    for (let y = 6; y < 29; y += 6) box(-40, y, -28, 6, 5, 23, 0);
    for (const y of [0, 5, 11, 17, 23, 29]) box(-41, y, -29, 8, 1, 25, y === 29 ? pine : honey);
    for (const z of [-29, -17, -5]) box(-41, 0, z, 8, 29, 1, honey);
    for (const z of [-28, -16]) {
        box(-34, 1, z, 1, 4, 11, pine);
        box(-33, 3, z + 4, 1, 1, 3, oak);
    }
    for (let row = 0; row < 4; row++)
        for (let half = 0; half < 2; half++) {
            const start = -28 + half * 12,
                y = row * 6 + 6;
            if ((row === 2 && half === 0) || (row === 0 && half === 1)) {
                box(-38, y, start + 1, 5, 3, 8, mint);
                box(-33, y + 1, start + 4, 1, 1, 2, ivory);
                box(-38, y + 3, start + 1, 5, 1, 8, 0x426263);
            } else {
                for (let k = 0; k < 10; k++) {
                    const h = 3 + ((k * 7 + row + half * 2) % 3);
                    box(-38, y, start + k, 4, h, 1, covers[(k * 3 + row + half) % 8]);
                    if ((k + row) % 4 === 0) cell(-34, y + 1, start + k, paper);
                }
            }
        }
    // A drawer pedestal and desk under the sea window.
    box(-25, 9, -29, 36, 2, 14, pine);
    box(-25, 8, -29, 36, 1, 14, oak);
    box(-24, 0, -28, 8, 8, 12, honey);
    for (let y = 1; y < 8; y += 3) {
        box(-24, y, -16, 8, 2, 1, 0xe1b27b);
        box(-22, y + 1, -15, 4, 1, 1, walnut);
    }
    for (const z of [-28, -18]) box(8, 0, z, 2, 8, 2, oak);
    box(8, 2, -28, 2, 1, 12, oak);
    box(-15, 11, -26, 15, 1, 10, 0x527776);
    // Pegboard, an open parts shelf and a small print.
    box(17, 17, -32, 21, 14, 1, 0xc99161);
    box(16, 16, -32, 23, 1, 5, pine);
    for (const x of [19, 35]) box(x, 14, -31, 1, 2, 3, oak);
    for (let j = 0; j < 4; j++) box(19 + j * 4, 17, -30, 3, 2, 3, [iron, sea, cream, oak][j]);
    box(16, 33, -32, 23, 1, 6, honey);
    for (let j = 0; j < 5; j++) box(19 + j * 3, 34, -31, 3, 1 + (j % 2), 3, covers[j]);
    box(-39, 19, -32, 9, 13, 1, oak);
    box(-38, 20, -31, 7, 11, 1, ivory);
    box(-37, 21, -30, 5, 8, 1, sea);
    box(-36, 23, -29, 3, 1, 1, paper);
    // A woven rug in front of the desk.
    disk(0, 0, 11, 17, 1, 0x355c64);
    disk(0, 0, 11, 16, 1, 0xc29364);
    disk(0, 0, 11, 15, 1, 0xf2d39c);
    disk(0, 0, 11, 14, 1, 0x467477);
    disk(0, 0, 11, 12, 1, 0x638b82);
    for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12;
        cell(Math.round(13 * Math.cos(a)), 0, 11 + Math.round(13 * Math.sin(a)), 0xb2c1a6);
    }
}

// A layer of unlit, stepped scenery in each window. It never blocks the sun.
function coastline(scene, side) {
    const layer = side ? at(scene, -44.1, 13, 28) : at(scene, -26, 14, -34.1);
    if (side) layer.rotation.y = Math.PI / 2;
    const width = side ? 27 : 39,
        height = side ? 23 : 22;
    const day = bricks(layer),
        late = bricks(layer);
    function strip(x, y, z, w, h, a, b) {
        day.put(x + w / 2, y + h / 2, z, w, h, 0.07, a);
        late.put(x + w / 2, y + h / 2, z + 0.018, w, h, 0.07, b);
    }
    strip(0, 0, 0, width, height, 0x96cee3, 0x455d82);
    strip(0, 10, 0.08, width, 6, 0xb9dfeb, 0x6b7d9f);
    strip(0, 9, 0.16, width, 3, 0xffefd3, 0xd1a48b);
    strip(0, 0, 0.23, width, 9, 0x5eacb4, 0x355567);
    strip(0, 7, 0.31, width, 2, 0x8cccd0, 0x4c737f);
    for (let x = 0; x < width; x++) {
        const k = side ? x : width - 1 - x;
        const h = Math.max(0, Math.round(1.5 + 1.7 * Math.cos(k * 0.34) + 1.55 * Math.cos(k * 0.15 + 1)));
        if (h) strip(x, 9, 0.28, 1, h, 0x82adb6, 0x505974);
        if (k < 9) strip(x, 6, 0.39, 1, Math.round((9 - k) * 0.85), 0x4e8e88, 0x344b58);
    }
    for (const [x, y, l] of [
        [8, 18, 7],
        [5, 17, 11],
        [0, 17, 4],
        [19, 14, 6],
        [21, 15, 2],
        [30, 19, 6],
        [31, 20, 2],
    ]) {
        if (x + l <= width) strip(x, y, 0.3, l, 1, 0xfffbeb, 0x75819a);
    }
    for (const [x, y] of [
        [2, 4],
        [10, 1],
        [12, 7],
        [20, 5],
        [22, 3],
        [27, 2],
        [32, 5],
    ]) {
        if (x + 3 <= width) strip(x, y, 0.47, 3, 0.38, 0xc6eae0, 0x89a4aa);
    }
    // Sailboat at the horizon.
    if (!side) {
        strip(10, 6, 0.55, 5, 0.65, 0x9c673d, 0x212e46);
        for (let i = 0; i < 4; i++) strip(10 + i, 7 + i, 0.55, 4 - i, 1, ivory, 0xcbb99e);
    }
    for (const [x, y] of [
        [2, 21],
        [5, 15],
        [15, 20],
        [18, 18],
        [26, 17],
        [35, 15],
    ]) {
        if (x < width) late.put(x, y, 0.6, 0.34, 0.34, 0.12, ivory);
    }
    day.end(true);
    const stars = late.end(true);
    stars.material.transparent = true;
    return (dusk) => {
        stars.material.opacity = dusk;
        stars.visible = dusk > 0.001;
    };
}

function furnishings(room) {
    const furniture = bricks(room),
        { put } = furniture;
    const lit = bricks(room);
    // Monitor, stand and a pixel landscape mirrored by a tiny terminal pane.
    put(-7, 12.4, -25, 6, 0.8, 3, iron);
    put(-7, 14, -25, 1.5, 4, 1, iron);
    put(-7, 19.3, -25, 16.4, 9.8, 1, 0x27393c);
    put(-7, 14.8, -24.44, 16, 0.8, 0.18, 0xa9b9ac);
    lit.put(-7, 19.64, -24.45, 15.3, 8.5, 0.3, 0x2a515d);
    lit.put(-9.98, 19.64, -24.24, 8.7, 8, 0.2, 0x81bdce);
    lit.put(-9.98, 17, -24.11, 8.7, 2.8, 0.12, 0x457c86);
    for (let i = 0; i < 14; i++) {
        const h = Math.max(0, 4 - Math.abs(i - 6) * 0.55);
        if (h) lit.put(-14 + i * 0.61, 17 + h / 2, -23.99, 0.62, h, 0.12, i < 7 ? 0x477264 : 0x375359);
    }
    lit.put(-9.2, 21.9, -24, 2, 0.5, 0.1, ivory);
    for (let i = 0; i < 6; i++) {
        const w = [3, 2, 3.8, 2.5, 1.2, 3][i];
        lit.put(-4.5 + w / 2, 22.5 - i, -24.21, w, 0.35, 0.1, [0xe6b16c, 0x91b3ab, 0xedddbc][i % 3]);
    }
    put(-7, 12.25, -18.6, 9.3, 0.5, 3.2, iron);
    for (let i = 0; i < 3; i++)
        for (let j = 0; j < 9; j++)
            put(-11 + j, 12.6, -19.6 + i, 0.89, 0.3, 0.8, i === 0 && j === 0 ? wine : cream);
    put(-1.1, 12.35, -18.7, 1.6, 0.7, 2.2, ivory);
    // Cup, little open notebook with a pencil and reading lamp.
    put(6, 12.3, -21, 2.4, 2.6, 2.4, 0xfbdfb1);
    put(6, 13.6, -21, 1.9, 0.1, 1.9, walnut);
    put(7.5, 12.5, -21, 0.7, 1.4, 0.6, cream);
    put(-19, 11.25, -18.6, 6, 0.5, 4.1, wine);
    for (const x of [-20.5, -17.5]) put(x, 11.6, -18.6, 2.8, 0.4, 3.8, ivory);
    put(-19, 11.98, -17.7, 4, 0.25, 0.24, brass);
    put(-22, 11.4, -25, 4, 0.8, 3, iron);
    put(-22, 16.5, -25, 0.6, 10, 0.7, iron);
    put(-20.4, 21.4, -25, 4, 0.7, 0.7, brass);
    put(-18.5, 21, -25, 2, 2, 2, sea);
    put(-18.5, 19.6, -25, 3.8, 1.2, 3.8, 0x3e7572);
    lit.put(-18.5, 18.8, -25, 3, 0.45, 3, 0xffd78f);
    // Swivel chair.
    const chair = at(room, -7, 0, -9.6);
    chair.rotation.y = -0.32;
    const seat = bricks(chair);
    seat.put(0, 3, 0, 2, 5, 2, iron);
    for (let i = -1; i <= 1; i += 2) {
        seat.put(i * 4, 0.6, 0, 1.5, 1.2, 1.5, iron);
        seat.put(0, 0.6, i * 4, 1.5, 1.2, 1.5, iron);
        seat.put(i * 3.9, 8, 4, 0.6, 6, 1, iron);
        seat.put(i * 5.2, 7.6, 0, 0.7, 4, 1.2, iron);
        seat.put(i * 5.2, 9.6, 0, 1, 0.8, 5.7, honey);
    }
    seat.put(0, 1, 0, 1, 1, 9, iron);
    seat.put(0, 1, 0, 9, 1, 1, iron);
    seat.put(0, 5.4, 0, 10, 1, 8, oak);
    seat.put(0, 6.5, 0, 10.2, 1.6, 8.4, 0x567b7d);
    seat.put(0, 11, 4, 10, 5, 1.6, 0x365f66);
    seat.put(0, 13.8, 4, 9.6, 0.7, 1.4, 0x668b86);
    seat.put(0, 11.4, 5, 9.6, 1, 1, honey);
    seat.end();

    // Small tools hung on the slatted board.
    for (let j = 0; j < 5; j++)
        for (let i = 0; i < 10; i++) put(18.5 + i * 2, 20.5 + j * 2, -30.95, 0.35, 0.38, 0.2, oak);
    for (const [x, c, len] of [
        [20, iron, 4],
        [23, wine, 5],
        [26, sea, 3],
    ]) {
        put(x, 26, -30.15, 0.5, len, 0.5, 0xbfc0a9);
        put(x, 26 - len * 0.45, -30, 1, 2, 1, c);
        put(x, 26 + len * 0.5, -30, 1.5, 1, 0.8, iron);
    }
    put(32, 25, -30, 6.4, 4.3, 0.55, ivory);
    put(32, 27, -29.5, 0.6, 0.6, 0.5, wine);
    for (let i = 0; i < 3; i++) put(31.5, 26 - i, -29.6, 4 - i * 0.6, 0.23, 0.1, 0x789494);
    // Thin seams in the flooring.
    for (let z = -30; z <= 30; z += 4) {
        put(0, 0.012, z, 87, 0.024, 0.08, 0xac7956);
        for (let x = -44 - ((((z + 34) / 4) * 9) % 19) + 20; x < 44; x += 20)
            put(x, 0.012, z + 2, 0.12, 0.024, 4, 0x9a6b4a);
    }
    // Potted trees, smaller plants and books.
    function fern(x, y, z, s, glaze) {
        const leaf = [0x326c59, 0x62905b, 0x548562, 0x83a95b, 0x396e55];
        put(x, y + s * 1.8, z, s * 4, s * 3.6, s * 4, glaze);
        put(x, y + s * 3.5, z, s * 4.6, s, s * 4.6, glaze);
        put(x, y + s * 4.03, z, s * 3.9, 0.14, s * 3.9, walnut);
        put(x, y + 6.7 * s, z, 0.6 * s, 5.6 * s, 0.6 * s, 0x557942);
        for (let i = 0; i < 9; i++) {
            const a = i * 2.4,
                h = 5.5 + i * 0.55;
            for (let k = 0; k < 3; k++) {
                const r = (k + 1) * 0.92;
                put(
                    x + Math.cos(a) * r * s,
                    y + (h + (k === 1 ? 0.65 : 0.2)) * s,
                    z + Math.sin(a) * r * s,
                    s * (k === 1 ? 2.4 : 1.65),
                    s * 1.4,
                    s * 1.8,
                    leaf[i % 5],
                );
            }
        }
    }
    fern(-37, 30, -10, 0.86, cream);
    fern(35, 34, -29, 0.68, 0xb46d49);
    fern(6, 11, -26, 0.62, wine);
    fern(-36, 0, -0.1, 1.16, 0xbc6a45);
    fern(35, 0, 23, 1.66, 0xdfcbaa);
    for (let i = 0; i < 4; i++) put(-37, 30.5 + i, -23, 5, 1, 7, covers[i]);
    for (const [x, z, n] of [
        [-32.6, -7, 6],
        [-32.5, -10, 9],
        [-37, -3.6, 7],
    ]) {
        for (let i = 0; i < 6; i++)
            put(-37 + ((x + 37) * i) / 5, 34 - i * 0.6, -10 + ((z + 10) * i) / 5, 1.6, 1.55, 1.6, 0x568551);
        for (let i = 0; i < n; i++)
            put(
                x + (i % 2) * 0.5,
                31 - i * 1.2,
                z + (i % 2) * 0.6,
                1.5,
                1.9,
                1.5,
                i % 2 ? 0x48805c : 0x71954d,
            );
    }
    for (let i = 0; i < 5; i++) put(-23 + i, 15.7, -30, 0.96, 3.5, 2.7, covers[i]);
    // A reading light by the bench.
    put(-24, 0.6, 24, 5, 1.2, 5, iron);
    put(-24, 12, 24, 0.7, 23, 0.7, brass);
    put(-24, 24.5, 24, 4, 1, 4, oak);
    const shade = bricks(room);
    for (let k = 0; k < 4; k++) shade.put(-24, 23.6 - k, 24, 5 + k, 1, 5 + k, k % 2 ? 0xffe7bb : 0xffefcf);
    lit.put(-24, 20, 24, 7, 0.35, 7, 0xffd08a);
    lit.put(-34, 28.75, -16, 0.6, 0.45, 23, 0xffdb93);
    lit.put(27.5, 32.6, -28, 18.6, 0.55, 0.65, 0xffde9f);
    furniture.end();
    lit.end(true);
    const lamp = shade.end();
    return (dusk) => {
        lamp.material.emissive.setRGB(dusk * 0.92, dusk * 0.48, dusk * 0.13);
    };
}

// A short, feathered shadow under the cutaway, independent of the height of its walls.
function baseShadow(scene) {
    const group = at(scene, 1, -5.01, -0.3);
    const surface = new T.PlaneGeometry();
    const ink = new T.MeshBasicMaterial({
        color: 0x38291e,
        opacity: 0.022,
        transparent: true,
        depthWrite: false,
    });
    for (let i = 0; i < 12; i++) {
        const layer = new T.Mesh(surface, ink);
        layer.scale.set(90 + i * 0.96, 70 + i * 0.96, 1);
        layer.rotation.x = -Math.PI / 2;
        group.add(layer);
    }
}

export function makeRoom() {
    const scene = new T.Scene();
    const cells = grid();
    architecture(cells);
    scene.add(cells.mesh());
    const back = coastline(scene, false),
        west = coastline(scene, true);
    const lamp = furnishings(scene);
    baseShadow(scene);
    const work = makeBench(at(scene, 27, 0, -12));
    const bed = at(scene, 1, 1, 12);
    bed.scale.setScalar(1.12);
    const pup = makeShiba(bed);
    const hemi = new T.HemisphereLight(0xfff7e6, 0xf7dbc1, 1.62);
    const sun = new T.DirectionalLight(0xffe6c5, 2.5);
    sun.position.set(-90, 78, 32);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(matchMedia("(pointer: coarse)").matches ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -69, right: 69, bottom: -69, top: 69, near: 15, far: 220 });
    sun.shadow.normalBias = 0.045;
    sun.shadow.bias = -0.00006;
    sun.shadow.camera.updateProjectionMatrix();
    const fill = new T.DirectionalLight(0xe8faff, 1.17);
    fill.position.set(35, 60, 70);
    scene.add(hemi, sun, fill);
    const lamps = [
        [-24, 18, 24, 155],
        [-18, 17, -23, 46],
        [26, 27, -11, 121],
        [-26, 23, -14, 85],
        [-6, 16, -20, 25],
        [7, 15, 14, 72],
    ].map(([x, y, z, power], i) => {
        const l = new T.PointLight(i === 4 ? 0x9ae2ff : 0xffbb6a, 0, 47, 1.44);
        l.position.set(x, y, z);
        scene.add(l);
        return { l, power };
    });
    const day = new T.Color(0xfff7e6),
        blue = new T.Color(0x8ba9df);
    let petAt = -10;
    function update(t, dusk) {
        back(dusk);
        west(dusk);
        pup(t, t - petAt);
        work(t, dusk);
        lamp(dusk);
        hemi.color.copy(day).lerp(blue, dusk);
        hemi.intensity = 1.62 - 1.1 * dusk;
        sun.intensity = 2.5 - 2.33 * dusk;
        fill.intensity = 1.17 - 1.11 * dusk;
        for (const { l, power } of lamps) l.intensity = power * (0.04 + 0.96 * dusk);
    }
    return {
        scene,
        update,
        pet(t) {
            petAt = t;
        },
    };
}
