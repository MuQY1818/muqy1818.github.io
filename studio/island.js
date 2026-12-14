import { grid } from "./voxel.js";

export const steel = 0x394f59,
    white = 0xf5f1df,
    orange = 0xdc763e,
    glass = 0x406279;
const wood = 0xa67447,
    sandstone = 0xd3c3a3;
const { sin, cos, floor, round, hypot, abs, max, min } = Math;
let seed = 1421;
export function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
}
function choose(A) {
    return A[floor(random() * A.length)];
}
const stone = [0x818a82, 0x91958b, 0x7f8884, 0x9da097, 0xa2a398, 0xa7a894];
const grass = [0x90b569, 0x91b96a, 0x94b76c, 0x99be70, 0x9dc073];
const foam = [0xcbf1e3, 0xeffcf6, 0x9ee3db];
const sea = [0x419799, 0x4aadae, 0x51b7af, 0x64c5b9, 0x7dcfbd, 0x95d8c8, 0xafe0cc];
const water = [0x50b4ae, 0x61c4b7, 0x65c6bd, 0x70cec4];
const cliff = (x, z) =>
    sin(0.43 * x + sin(z * 0.29)) * 1.25 + cos(z * 0.5 - x * 0.06) * 1.57 + cos(x * 0.18 + z * 0.24) * 2.1;
const stream = (z) => -10 + round(2 * sin((z + 6) / 6));

export function terrain() {
    const { cell, box, disk, mesh } = grid();
    const heights = new Map();
    const shore = new Uint8Array(102 * 96);
    function markLand(x, z) {
        shore[(z + 48) * 102 + x + 51] = 1;
    }
    function height(x, z) {
        const k = x * 150 + z;
        if (heights.has(k)) return heights.get(k);
        const r = cliff(x, z),
            d = hypot(x + 4, (z + 6) * 1.21) + r;
        let h = round((41 - d) * 0.79);
        h = min(h, 19);
        const ridge = hypot(x + 18, z + 17) + r;
        if (ridge < 21) h = max(h, min(30, round(12 + (21 - ridge) * 1.34)));
        if (ridge < 9) h = 31;
        const shoulder = hypot(x - 12, (z + 9) * 1.37) + r * 0.45;
        if (shoulder < 29) h = max(h, min(19, round((30 - shoulder) * 2.75)));
        const pad = hypot(x - 20, z - 18) + r * 0.33;
        if (pad < 17) h = max(h, min(8, round((17 - pad) * 1.94)));
        if (x >= 0 && x <= 28 && z >= -21 && z <= 5) h = 19;
        // The valley cuts three distinct shelves into the bedrock.
        const dx = abs(x - stream(z));
        if (z >= -21 && z < 13 && dx <= 5) {
            h = z < -10 ? 27 : z <= 6 ? 18 : 9;
        }
        if (z >= -10 && z <= 6 && dx < 17) h = 19;
        if (z > 6 && z <= 13 && dx <= 8) h = 9;
        if (z > 13 && dx <= max(6, round((z - 10) * 0.71))) h = min(h, 0);
        if (z > 6 && dx > 8 && dx < 13) h = min(h, 10);
        if (z > 6 && z < 15 && x >= 4 && x < 14) h = 8;
        if (x >= 13 && x <= 28 && z >= 14 && z <= 25) h = 8;
        if (z > 6 && z < 26 && x >= 5 && x <= 13) h = 8;
        if (z >= 18 && z <= 30 && x >= 4 && x <= 16) h = min(8, 32 - z);
        if (z >= 28 && x >= 10 && x <= 19) h = min(27 - z, h);
        if (z >= 32 && x < 24) h = min(h, 31 - z);
        if (z > 6 && z < 19 && x >= -34 && x < -20) h = max(h, round((20 - z) * 0.72));
        h = round(h);
        heights.set(k, h);
        return h;
    }
    const top = (x, z) => max(0, height(x, z));
    for (let x = -51; x <= 50; x++)
        for (let z = -48; z <= 47; z++) {
            const h = height(x, z);
            if (h <= 0) {
                const proximity = max(
                    0,
                    min(6, floor(6.75 + h * 0.46 + sin(x * 0.24 + cos(z * 0.58)) * 0.41 + random() * 0.31)),
                );
                box(x, -7, z, 1, 3, 1, 0x265864);
                box(x, -4, z, 1, 2, 1, 0x327783);
                cell(x, -2, z, 0x408e93);
                cell(x, -1, z, sea[proximity]);
                continue;
            }
            markLand(x, z);
            const sand = h < 3;
            const base = choose(stone);
            box(x, -7, z, 1, h + 6, 1, base);
            const exposed = max(h - top(x - 1, z), h - top(x + 1, z), h - top(x, z - 1), h - top(x, z + 1));
            for (let y = -6; y < h - 1; y++) {
                if (y < 0) cell(x, y, z, y < -3 ? 0x325766 : 0x517f80);
                else if (exposed >= 2) {
                    const j = round(
                        sin(x * 0.32 + z * 0.41 + y * 0.08) * 1.2 + cos(y * 0.85 - z * 0.2) + 2.5,
                    );
                    cell(x, y, z, stone[j]);
                }
            }
            if (h > 3) cell(x, h - 2, z, choose([0x7d855c, 0x8f926c, 0x808a68]));
            cell(x, h - 1, z, sand ? choose([0xe6d6af, 0xe8d5a8, 0xe1d4b4]) : choose(grass));
            const dx = abs(x - stream(z));
            if (dx <= 3 && z >= -20 && z <= 13) {
                cell(x, h - 1, z, choose(water));
                if (dx === 3 && random() < 0.6) cell(x, h - 1, z, choose(foam));
            } else if (
                !sand &&
                random() < 0.094 &&
                !(x > -1 && x < 30 && z > -24 && z < 26) &&
                !(abs(z - 1) < 3 && x > -28)
            ) {
                cell(x, h, z, choose([0x699454, 0x78a453, 0x8fa954, 0xb0bb70, 0xf3e3a2, 0xffffdc]));
            }
        }
    for (let [z, high, low] of [
        [-10, 27, 19],
        [7, 19, 9],
        [14, 9, 0],
    ]) {
        const x0 = stream(z - 1);
        for (let x = x0 - 3; x <= x0 + 3; x++) {
            const skip = abs(x - x0) === 3;
            const depth = skip ? 1 : 2;
            const c = skip ? 0xc1ece6 : choose([0x79cdd3, 0x91ded8, 0x6fc8cd, 0x78c9c5]);
            box(x, low - 1, z, 1, high - low + 1, depth, c);
            cell(x, high - 1, z, choose(foam));
            for (let j = 0; j < 3; j++) {
                cell(x, low, z + depth + j, choose(foam));
                if (random() < 0.35) cell(x, low + 1, z + depth + j, 0xf9fff1);
            }
        }
    }
    // Wet stones at the foot of the falls.
    for (let i = 0; i < 120; i++) {
        const x = round(-9 + random() * 17),
            z = round(16 + random() * 7);
        if (height(x, z) <= 0) cell(x, -1, z, choose([...water, ...foam]));
    }
    function fir(x, z, h) {
        const y = top(x, z),
            r = round(h / 4.7);
        const deep = choose([0x245953, 0x2b6558, 0x25625b, 0x336753]);
        const mid = choose([0x3e8265, 0x50895a, 0x45876a, 0x337963]);
        const tip = choose([0x629960, 0x689e66, 0x729b62, 0x5a976c]);
        box(x - 1, y - 2, z, 2, h - 2, 1, 0x70513a);
        for (let j = 0; j < 4; j++) {
            const rad = max(1, round(r * (1 - 0.22 * j))),
                b = y + round(h * (0.17 + 0.205 * j));
            disk(x, b, z, rad, 1, deep);
            disk(x, b + 1, z, rad, 1, mid);
            if (rad > 1) disk(x, b + 2, z, rad - 1, 2, mid);
            for (let a = 0; a < 9; a++) {
                const t = random() * 6.28;
                const k = max(1, rad - 1);
                cell(x + round(cos(t) * k), b + 2, z + round(sin(t) * k), tip);
            }
        }
        box(x, y + h - 3, z, 1, 4, 1, tip);
    }
    const forest = [
        [-36, -6, 18],
        [-33, 1, 13],
        [-29, 8, 19],
        [-25, 12, 14],
        [-28, 16, 10],
        [-21, 8, 12],
        [-36, -16, 13],
        [-30, -24, 14],
        [-23, -26, 18],
        [-18, -29, 13],
        [-11, -30, 16],
        [-5, -32, 11],
        [-2, -26, 14],
        [5, -29, 12],
        [15, -28, 16],
        [24, -24, 12],
        [29, -19, 12],
        [32, -9, 8],
        [34, -3, 14],
        [33, 3, 12],
        [31, 9, 11],
        [31, 16, 10],
        [-26, -5, 10],
        [-22, -9, 12],
        [-4, -7, 8],
        [-17, -3, 8],
        [-35, 10, 8],
        [-37, 4, 11],
        [29, 24, 9],
        [4, 19, 8],
        [23, 14, 12],
        [27, 19, 8],
        [20, 24, 7],
    ];
    forest.forEach(([x, z, h]) => fir(x, z, h));
    for (const [x, z, s] of [
        [-35, 21, 4],
        [-31, 23, 2],
        [-24, 27, 2],
        [37, 20, 3],
        [40, -9, 2],
        [-43, -28, 3],
        [23, 37, 2],
    ]) {
        for (let a = -s; a <= s; a++)
            for (let b = -s; b <= s; b++) if (hypot(a, b) <= s + 0.33) markLand(x + a, z + b);
        disk(x, -1, z, s, 2, stone[1]);
        disk(x, 1, z, s - 1, 2, stone[3]);
        disk(x, 3, z, max(0, s - 2), 1, grass[1]);
    }
    // Timber crossing.
    for (let x = -23; x < 6; x++) {
        box(x, 20, -1, 1, 1, 6, choose([wood, 0xc59360, 0xbc8754, 0xd4a575]));
        if (x % 5 === 0) for (const z of [-1, 4]) box(x, 15, z, 1, 9, 1, 0x784b38);
    }
    for (const z of [-1, 4]) {
        box(-23, 19, z, 29, 1, 1, 0x5d4335);
        box(-23, 23, z, 29, 1, 1, 0xc38349);
    }
    for (let j = 0; j < 12; j++) {
        const y = 19 - j,
            z = 6 + j;
        box(6, 5, z, 6, y - 4, 1, 0xb2ab98);
        box(6, y, z, 6, 1, 1, sandstone);
        for (const x of [5, 12]) box(x, y, z, 1, 2, 1, steel);
    }
    for (let z = 17; z < 25; z++) box(7, 8, z, 6, 1, 1, 0xcbbb97);
    // Timber quay. The dinghy moves independently of the mooring posts.
    for (let j = 0; j < 12; j++) box(4, 1, 30 + j, 6, 1, 1, j % 3 ? 0xb48554 : 0xc5996b);
    for (let z = 24; z < 31; z++) box(5, 1, z, 5, 1 + max(0, 30 - z), 1, wood);
    for (const z of [30, 34, 38]) for (const x of [4, 9]) box(x, -1, z, 1, 4, 1, 0x664934);
    for (let i = 0; i < 7; i++) box(5, 8 - i, 24 + i, 5, 1, 1, 0xb6875a);
    // A grassy lookout with a bench facing the cove.
    for (let i = 0; i < 48; i++) {
        const x = 13 + floor(random() * 14),
            z = 16 + floor(random() * 9);
        if (x >= 14 && x <= 20 && z >= 18 && z <= 22) continue;
        cell(x, 8, z, choose([0x50935d, 0x789958, 0xb9c575, 0xffdc80, 0xf7f4db]));
    }
    for (const x of [14, 19]) box(x, 8, 19, 1, 2, 2, steel);
    box(14, 10, 19, 6, 1, 2, 0xbf8852);
    box(14, 11, 19, 6, 1, 1, 0xc6915d);
    for (const [x, z] of [
        [14, 22],
        [14, 23],
        [15, 23],
        [16, 23],
        [17, 23],
        [18, 23],
        [19, 23],
        [20, 23],
    ])
        cell(x, 7, z, 0xb3ac86);
    // Path lights along the bridge and quay.
    for (const [x, y, z] of [
        [12, 8, 22],
        [5, 2, 38],
        [-18, 21, 4],
    ]) {
        box(x, y, z, 1, 3, 1, steel);
        box(x, y + 3, z, 1, 1, 1, 0xffd497);
        cell(x, y + 4, z, steel);
    }
    observatory({ cell, box });
    const roof = grid();
    observatoryRoof(roof);
    return { land: mesh(), roof: roof.mesh(), shore };
}

function observatory({ cell, box }) {
    // A white research pavilion, glazed on the sea side.
    box(1, 14, -22, 26, 6, 26, 0x93968b);
    box(0, 20, -23, 28, 1, 29, 0xe8debf);
    // Leave the pavilion hollow so the furnished interior is visible as the dome lifts.
    box(2, 21, -21, 1, 10, 24, white);
    box(2, 21, -21, 24, 10, 1, white);
    box(25, 21, -21, 1, 10, 24, steel);
    box(2, 21, -21, 24, 1, 24, 0xbd8c5a);
    box(3, 23, -22, 22, 8, 1, glass);
    box(2, 21, 2, 24, 10, 1, steel);
    box(3, 22, 3, 22, 9, 1, glass);
    box(26, 22, -20, 1, 9, 23, glass);
    for (let i = 0; i < 22; i++) {
        const dark = i % 5 === 0;
        const col = dark ? steel : choose([0x38586a, 0x496373, 0x4b6c7c]);
        box(i + 3, 22, 3, 1, 9, 1, col);
        box(26, 22, i - 19, 1, 9, 1, col);
        if (!dark) {
            box(i + 3, 29, 3, 1, 2, 1, 0x74949e);
            box(26, 28, i - 19, 1, 3, 1, 0x6c8995);
            cell(i + 3, 22, 3, 0x263b49);
        }
    }
    for (const x of [2, 9, 20, 25]) box(x, 21, 4, 1, 10, 1, white);
    for (const z of [-19, -9, 2]) box(27, 21, z, 1, 10, 1, white);
    for (const x of [4, 6]) box(x, 22, 4, 1, 8, 1, wood);
    box(11, 21, 4, 6, 10, 1, 0x956748);
    box(12, 25, 4, 4, 4, 1, 0x334c58);
    cell(16, 23, 5, 0xe8ca94);
    // Shaded workbench behind the east windows.
    box(18, 21, -17, 10, 10, 9, 0);
    box(18, 21, -17, 9, 1, 9, 0x976c4b);
    box(26, 22, -17, 1, 1, 9, wood);
    box(26, 30, -17, 1, 1, 9, steel);
    box(26, 23, -17, 1, 7, 1, steel);
    box(18, 22, -17, 1, 9, 9, 0x997e61);
    box(19, 22, -17, 7, 9, 1, 0x486067);
    for (const z of [-15, -10]) for (const x of [21, 25]) box(x, 22, z, 1, 2, 1, steel);
    box(21, 24, -15, 5, 1, 6, 0xddc192);
    box(23, 25, -15, 2, 1, 2, steel);
    for (let j = 0; j < 4; j++) box(19, 22 + j * 2, -16, 2, 1, 5, wood);
    for (let j = 0; j < 4; j++) box(6 + j * 5, 22, -22, 1, 9, 1, steel);
    for (const pos of [5, 10, 15, 20]) box(pos, 24, -22, 1, 1, 1, white);
}

// A separate shell can lift away without changing the rest of the island mesh.
function observatoryRoof({ box, disk, cell }) {
    box(0, 31, -23, 29, 1, 29, 0x916d4e);
    box(-1, 32, -24, 31, 2, 31, white);
    box(1, 34, -22, 27, 1, 26, 0x858c8b);
    for (let i = 0; i < 3; i++) {
        box(3, 35, -19 + i * 7, 5, 1, 6, 0x2d4b5c);
        for (let j = 1; j < 6; j += 2) box(3, 35, -19 + i * 7 + j, 5, 1, 1, 0x48677b);
    }
    // Observatory with an open meridian slit.
    disk(17, 35, -9, 9, 3, 0xded9c7);
    disk(17, 38, -9, 9, 1, steel);
    for (let h = 0; h <= 9; h++) {
        const r = round(Math.sqrt(81 - h * h));
        disk(17, 39 + h, -9, r, 1, white);
        box(15, 39 + h, -9, 4, 1, r + 1, 0x364956);
        if (r >= 3) for (const x of [14, 19]) box(x, 39 + h, -9, 1, 1, r, 0xaab7b8);
    }
    box(16, 45, -7, 2, 3, 4, steel);
    box(16, 47, -5, 2, 2, 3, 0x477383);
    box(23, 35, -19, 2, 4, 2, 0x969c98);
    box(23, 39, -19, 1, 13, 1, steel);
    for (let j = 0; j < 3; j++) box(21, 43 + j * 3, -19, 5, 1, 1, steel);
    cell(23, 52, -19, orange);
}
