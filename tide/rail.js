import * as T from "./vendor/three.module.min.js";

const v = (x, y, z) => new T.Vector3(x, y, z);
const dark = 0x242644,
    rail = 0x474264;
const axis = v(0, 1, 0),
    matrix = new T.Matrix4();
const box = new T.BoxGeometry(),
    round = new T.CylinderGeometry(1, 1, 1, 12);
const ball = new T.SphereGeometry(1, 14, 10);
const mat = new T.MeshLambertMaterial(),
    lit = new T.MeshBasicMaterial();
// The mirror buffer stores the same display colors as the canvas.
function displaySpace(m) {
    m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
            "#include <colorspace_fragment>",
            "gl_FragColor = sRGBTransferOETF(gl_FragColor);",
        );
    };
    return m;
}
displaySpace(mat);
displaySpace(lit);
export function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
}

// Batch repeated shapes in the local coordinates of each moving part.
export function build(parent, draw) {
    const lists = new Map();
    function shape(geo, color, p, size, rot, light) {
        let key = geo.id * 2 + Number(!!light);
        if (!lists.has(key)) lists.set(key, { geo, light, items: [] });
        const q = rot?.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...(rot || [])));
        lists.get(key).items.push([matrix.compose(v(...p), q, v(...size)).clone(), new T.Color(color)]);
    }
    function cube(c, x, y, z, w, h, d, r, l) {
        shape(box, c, [x, y, z], [w, h, d], r, l);
    }
    function cyl(c, x, y, z, r, h, rot, l) {
        shape(round, c, [x, y, z], [r, h, r], rot, l);
    }
    function orb(c, x, y, z, r, l) {
        shape(ball, c, [x, y, z], typeof r === "number" ? [r, r, r] : r, null, l);
    }
    function beam(c, a, b, r, l) {
        const start = v(...a),
            end = v(...b),
            mid = start.clone().lerp(end, 0.5),
            dir = end.sub(start);
        cyl(c, ...mid, r, dir.length(), new T.Quaternion().setFromUnitVectors(axis, dir.normalize()), l);
    }
    draw({ cube, cyl, orb, beam });
    for (const { geo, light, items } of lists.values()) {
        const mesh = new T.InstancedMesh(geo, light ? lit : mat, items.length);
        items.forEach(([m, c], i) => {
            mesh.setMatrixAt(i, m);
            mesh.setColorAt(i, c);
        });
        parent.add(mesh);
    }
}
export function tex(draw, w = 256, h = w) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext("2d"), w, h);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
}
const halo = tex((ctx, w) => {
    const r = w / 2,
        g = ctx.createRadialGradient(r, r, 0, r, r, r);
    for (const [s, a] of [
        [0, 1],
        [0.07, 0.85],
        [0.18, 0.48],
        [0.35, 0.22],
        [0.64, 0.065],
        [1, 0],
    ])
        g.addColorStop(s, "rgba(255,255,255," + a + ")");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
});
export function glow(g, x, y, z, size, color = 0xff9439, opacity = 0.72) {
    const mesh = new T.Sprite(
        new T.SpriteMaterial({
            map: halo,
            color,
            opacity,
            transparent: true,
            blending: T.AdditiveBlending,
            depthWrite: false,
            fog: false,
        }),
    );
    g.add(mesh);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    return mesh;
}
export function plane(g, map, x, y, z, width, height, alpha = 0.05) {
    const m = displaySpace(
        new T.MeshBasicMaterial({
            map,
            transparent: true,
            side: T.DoubleSide,
            alphaTest: alpha,
            forceSinglePass: true,
        }),
    );
    const mesh = new T.Mesh(new T.PlaneGeometry(width, height, 1, 1), m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
}
export function wire(g, p1, p2, sag, thick = 0.014, c = dark) {
    const a = v(...p1),
        b = v(...p2),
        m = a.clone().lerp(b, 0.5);
    m.y -= sag * 2;
    const geo = new T.TubeGeometry(new T.QuadraticBezierCurve3(a, m, b), 18, thick, 5, false);
    const tube = new T.Mesh(geo, displaySpace(new T.MeshBasicMaterial({ color: c })));
    g.add(tube);
}
export function deck(g, x, y, z, width, depth) {
    const base = group(g, x, y, z);
    build(base, ({ cube, cyl }) => {
        cube(dark, 0, -0.23, 0, width, 0.36, depth);
        const count = Math.ceil(width / 0.27),
            step = width / count;
        for (let i = 0; i < count; i++) {
            const px = i * step - width / 2 + step / 2;
            cube(
                [0x865f66, 0x916b6b, 0x92646b, 0x986f73, 0xae7c72][(i * i + 2 * i + 3) % 5],
                px,
                -0.045,
                0,
                step - 0.011,
                0.09,
                depth + 0.06,
            );
            for (const side of [-1, 1]) cyl(rail, px, 0.002, (depth / 2 - 0.15) * side, 0.017, 0.008);
        }
        for (let px = 0.36 - width / 2; px < width / 2; px += 1.8)
            for (const sign of [1, -1]) {
                const pz = sign * (depth / 2 - 0.31);
                cyl(dark, px, -1.13, pz, 0.109, 2.1);
                cyl(rail, px, -0.45, pz, 0.135, 0.12);
            }
        for (const s of [1, -1]) {
            cube(0xe2a073, 0, -0.07, (depth / 2 + 0.026) * s, width, 0.03, 0.05);
            cube(rail, 0, -0.26, (depth / 2 + 0.008) * s, width, 0.08, 0.04);
        }
    });
    return base;
}

export function stationSign(g, x, y, z) {
    const m = group(g, x, y, z);
    build(m, ({ cube, cyl, beam }) => {
        cyl(dark, 0, 2.44, 0, 0.079, 4.9);
        for (const yy of [0.35, 1.69, 2.32, 3.43, 4.42]) cyl(rail, 0, yy, 0, 0.093, 0.095);
        cube(dark, 0.43, 3.78, 0, 1.16, 0.065, 0.087);
        beam(dark, [0, 3.27, 0], [0.76, 3.78, 0], 0.023);
        cyl(dark, 0.95, 3.68, 0, 0.023, 0.21);
        cyl(rail, 0.95, 3.54, 0, 0.225, 0.052);
        for (const x of [-0.42, 1.18]) beam(rail, [x, 3.26, 0], [0.14 + x * 0.55, 3.78, 0], 0.017);
        cyl(0xfff1b8, 0.95, 3.475, 0, 0.128, 0.08, null, true);
        cube(dark, -0.24, 4.46, 0, 1.42, 0.07, 0.11);
        for (let i = -1; i < 2; i++) cyl(0x65516b, i * 0.46 - 0.22, 4.59, 0, 0.05, 0.22);
        cube(0x252a48, 0.38, 2.86, 0.085, 2.15, 0.88, 0.12);
        cube(0x594e66, 0.38, 2.85, 0.07, 2.23, 0.96, 0.1);
    });
    const sign = tex(
        (c, w, h) => {
            const enamel = c.createLinearGradient(0, 0, 0, h);
            enamel.addColorStop(0, "#ffedc8");
            enamel.addColorStop(1, "#c1c9c6");
            c.fillStyle = enamel;
            c.fillRect(0, 0, w, h);
            c.lineWidth = 3;
            c.strokeStyle = "#4b5961";
            c.strokeRect(8, 8, w - 16, h - 16);
            c.fillStyle = "#273a50";
            c.textAlign = "center";
            c.font = "600 79px serif";
            c.fillText("知 行 合 一", w / 2, 102);
            c.fillRect(10, 126, 492, 7);
            c.font = "500 29px Georgia,serif";
            c.fillText("W E I J U E    B U", w / 2, 177);
            for (const x of [24, w - 24])
                for (const y of [24, h - 24]) {
                    c.beginPath();
                    c.arc(x, y, 4, 0, 2 * Math.PI);
                    c.fill();
                }
            c.beginPath();
            c.moveTo(384, 162);
            c.lineTo(453, 162);
            c.lineTo(439, 151);
            c.stroke();
            c.beginPath();
            c.moveTo(128, 162);
            c.lineTo(58, 162);
            c.lineTo(72, 151);
            c.stroke();
        },
        512,
        204,
    );
    plane(m, sign, 0.38, 2.86, 0.153, 2.08, 0.804);
    glow(m, 0.95, 3.46, 0.16, 1.8);
    for (let i = -1; i <= 1; i++) {
        const j = i * 0.46 - 0.22;
        wire(m, [j - 9, 6.6, -4], [j, 4.68, 0], 0.59);
        wire(m, [j, 4.68, 0], [j - 4, 2.91, -12.8], 1.16);
    }
    return m;
}

export function railway(scene) {
    const g = group(scene, 0, 0, -38);
    // Light concrete spans and an overhead line, passing behind every stop.
    build(g, ({ cube, cyl, beam }) => {
        cube(0x4a5061, 55, 1.61, 0, 310, 0.48, 2.37);
        cube(0x283950, 55, 1.96, 0, 310, 0.26, 2.55);
        cube(0xffac79, 55, 2.045, 1.28, 310, 0.045, 0.05, null, true);
        for (let i = -10; i < 22; i++) {
            const x = i * 10;
            cube(0x51496a, x, 0.65, 0, 0.73, 1.65, 1.75);
            cube(0x423d64, x, 1.27, 0, 1.36, 0.35, 2.09);
            cube(0x38365b, x, 0.11, 0, 1.28, 0.22, 2.05);
            for (const s of [-1, 1]) beam(rail, [x, 0.94, 1.04], [x + s * 1.26, 1.66, 1.04], 0.114);
            if (i % 2 === 0) {
                cyl(0x383451, x, 4.43, -1, 0.053, 4.8);
                cube(rail, x, 6.46, -0.25, 0.098, 0.087, 2.7);
                beam(dark, [x, 5.39, -1], [x, 6.47, 0.77], 0.043);
                cube(dark, x, 6.22, 0, 0.08, 0.41, 0.08);
                wire(g, [x, 6.46, -1], [x + 20, 6.46, -1], 0.57, 0.018);
            }
        }
        cube(dark, 55, 6.06, 0, 310, 0.028, 0.026);
    });
    const train = group(g);
    build(train, ({ cube, cyl, beam }) => {
        for (let car = 0; car < 3; car++) {
            const x = -car * 8.85;
            cube(0x2f3452, x, 2.3, 0, 8.72, 0.39, 1.64);
            cube(0xb44036, x, 3.47, 0, 8.64, 2.11, 1.98);
            cube(0xdfb998, x, 3.715, 0, 8.66, 1.15, 2);
            cube(0x494462, x, 4.58, 0, 8.55, 0.19, 1.86);
            cube(0xbb7671, x, 2.77, 0, 8.63, 0.08, 2.01);
            for (let i = -4; i <= 4; i++) {
                let xx = x + i * 0.92;
                if (i % 3 === 0) {
                    cube(0x603848, xx, 3.48, 1.008, 0.81, 1.89, 0.03);
                    cube(0xb44937, xx, 3.48, 1.03, 0.756, 1.86, 0.03);
                }
                cube(dark, xx, 3.76, 1.052, 0.775, 0.9, 0.034);
                cube(
                    (i + car) % 3 === 0 ? 0xffbf78 : 0xffe3ad,
                    xx,
                    3.77,
                    1.075,
                    0.698,
                    0.788,
                    0.025,
                    null,
                    true,
                );
                cube(0x5a3849, xx, 3.98, 1.098, 0.719, 0.03, 0.018);
                if (i % 3 === 0) cube(dark, xx, 3.53, 1.1, 0.034, 1.87, 0.016);
                if ((i * 11 + car) % 3 === 1) cyl(0x654956, xx - 0.1, 3.51, 1.102, 0.103, 0.26);
            }
            for (const sign of [-1, 1]) {
                cube(rail, x + sign * 2.38, 4.77, 0, 1.35, 0.22, 1.11);
                for (let j = -1; j < 2; j += 2)
                    cyl(dark, x + sign * 2.95 + j * 0.35, 2.31, 0.77, 0.26, 0.32, [Math.PI / 2, 0, 0]);
            }
            if (car !== 1) {
                beam(dark, [x - 0.55, 4.68, 0], [x + 0.55, 5.39, 0], 0.052);
                beam(dark, [x + 0.55, 5.39, 0], [x - 0.3, 6.04, 0], 0.045);
                cube(rail, x - 0.28, 6, 0, 0.64, 0.07, 1.22);
            }
        }
        cube(dark, 4.327, 3.78, 0, 0.035, 1.05, 1.73);
        cube(0xffda8e, 4.36, 3.78, 0, 0.025, 0.77, 1.57, null, true);
        for (let i of [-1, 1]) cube(0xfff7bf, 4.37, 2.94, i * 0.63, 0.064, 0.19, 0.24, null, true);
    });
    glow(train, 4.41, 2.95, 0.75, 1.82, 0xffb74a);
    for (let i = 0; i < 3; i++) glow(train, -8.85 * i, 3.75, 1.22, 4.38, 0xff9013, 0.22);
    return (t, x) => {
        // Keep the line moving across the coast while the camera travels.
        train.position.x = ((((t * 2.03 + 24.4 - x) % 102) + 102) % 102) - 31 + x;
    };
}
