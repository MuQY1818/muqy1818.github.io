import * as T from "./vendor/three.module.min.js";

// A continuous integer lattice, including invisible cells below the landscape.
// Only the exposed faces leave the CPU. Lighting samples the same solid volume.
// Keep a ten-cell margin for the furthest occlusion samples on all axes.
const N = 128,
    ROW = N * N,
    SHIFT = 64 + N * 24 + ROW * 64;
const axes = [1, N, ROW];
const dirs = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [-1, 0, 0],
    [0, -1, 0],
    [0, 0, -1],
];
export function grid() {
    const data = new Uint32Array(ROW * N);
    const key = (x, y, z) => SHIFT + x + y * N + z * ROW;
    function cell(x, y, z, c) {
        data[key(x, y, z)] = c;
    }
    function box(x, y, z, w, h, d, c) {
        for (let zz = z; zz < z + d; zz++)
            for (let yy = y; yy < y + h; yy++) {
                let i = key(x, yy, zz);
                data.fill(c, i, i + w);
            }
    }
    function disk(x, y, z, r, h, c) {
        for (let i = -r; i <= r; i++) {
            let d = Math.floor(Math.sqrt((r + 0.33) ** 2 - i * i));
            box(x - d, y, z + i, 2 * d + 1, h, 1, c);
        }
    }
    function mesh() {
        // Integral volume for constant-cost near and far occlusion.
        const sum = new Int32Array(data.length);
        for (let k = ROW; k < data.length; k++) sum[k] = (data[k] ? 1 : 0) + sum[k - ROW];
        for (let k = N; k < data.length; k++) if (k % ROW >= N) sum[k] += sum[k - N];
        for (let k = 1; k < data.length; k++) if (k % N) sum[k] += sum[k - 1];
        function density(i, r) {
            const lo = i - r * (1 + N + ROW),
                side = r * 2,
                x = side,
                y = side * N,
                z = side * ROW;
            return (
                (sum[lo + x + y + z] -
                    sum[lo + x + y] -
                    sum[lo + x + z] -
                    sum[lo + y + z] +
                    sum[lo + x] +
                    sum[lo + y] +
                    sum[lo + z] -
                    sum[lo]) /
                side ** 3
            );
        }
        const positions = [],
            colors = [],
            normals = [],
            indices = [];
        const palette = new Map();
        for (let z = -54; z <= 54; z++)
            for (let y = -8; y <= 88; y++)
                for (let x = -54; x <= 54; x++) {
                    const k = key(x, y, z);
                    if (!data[k]) continue;
                    let c = palette.get(data[k]);
                    if (!c) {
                        c = new T.Color(data[k]);
                        palette.set(data[k], c);
                    }
                    for (let f = 0; f < 6; f++) {
                        const axis = f % 3,
                            sign = f < 3 ? 1 : -1;
                        const a = k + sign * axes[axis];
                        if (data[a]) continue;
                        const id = positions.length / 3;
                        const u = (axis + 1) % 3,
                            v = (axis + 2) % 3;
                        const center = [x, y, z];
                        if (sign === 1) center[axis]++;
                        for (let j = 0; j < 4; j++) {
                            const i1 = Number(j === 1 || j === 2),
                                i2 = Number(j >= 2);
                            const du = (i1 * 2 - 1) * axes[u],
                                dv = (i2 * 2 - 1) * axes[v];
                            const sides = Number(!!data[a + du]) + Number(!!data[a + dv]);
                            const ao = sides === 2 ? 3 : sides + Number(!!data[a + du + dv]);
                            const near = density(a + sign * axes[axis] + i1 * axes[u] + i2 * axes[v], 2);
                            const far = density(a + sign * axes[axis] * 4 + i1 * axes[u] + i2 * axes[v], 5);
                            const shade = Math.max(0.24, (1 - 0.134 * ao) * (1 - 0.57 * near - 0.59 * far));
                            const p = center.slice();
                            p[u] += i1;
                            p[v] += i2;
                            positions.push(...p);
                            normals.push(...dirs[f]);
                            colors.push(c.r * shade, c.g * shade, c.b * shade);
                        }
                        if (sign > 0) indices.push(id, id + 1, id + 2, id, id + 2, id + 3);
                        else indices.push(id, id + 2, id + 1, id, id + 3, id + 2);
                    }
                }
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
        geo.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
        geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
        geo.setIndex(indices);
        const result = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true }));
        result.castShadow = result.receiveShadow = true;
        return result;
    }
    return { cell, box, disk, mesh };
}

export function bricks(parent) {
    const items = [];
    function put(x, y, z, w, h, d, c) {
        const m = new T.Matrix4().makeScale(w, h, d);
        m.setPosition(x, y, z);
        items.push([m, new T.Color(c)]);
    }
    function end(lit = false) {
        const mat = lit ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial();
        const obj = new T.InstancedMesh(new T.BoxGeometry(), mat, items.length);
        items.forEach(([m, c], i) => {
            obj.setMatrixAt(i, m);
            obj.setColorAt(i, c);
        });
        obj.castShadow = obj.receiveShadow = !lit;
        parent.add(obj);
        return obj;
    }
    return { put, end };
}
