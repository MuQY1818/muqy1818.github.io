import * as T from "./vendor/three.module.min.js";

// Small, pixel-painted landscapes live just outside each window. Different
// layers move at different speeds when the viewer orbits the desk.
export function seascape(scene, west) {
    const width = west ? 27 : 39,
        height = west ? 23 : 22;
    const canvas = document.createElement("canvas");
    const W = (canvas.width = width * 4),
        H = (canvas.height = height * 4);
    const ctx = canvas.getContext("2d", { alpha: false });
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.magFilter = T.NearestFilter;
    const pane = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }));
    if (west) {
        pane.rotation.y = Math.PI / 2;
        pane.position.set(-43.7, 13 + height / 2, 28 - width / 2);
    } else pane.position.set(-26 + width / 2, 14 + height / 2, -33.7);
    scene.add(pane);
    const { sin, cos, round } = Math;
    const stars = Array.from({ length: 52 }, (_, i) => [(i * 71) % W, (i * i * 43 + 17 * i) % 44]);
    function pixel(x, y, w, h, c) {
        ctx.fillStyle = c;
        ctx.fillRect(round(x), round(y), w, h);
    }
    function ramp(y, h, a, b) {
        const grad = ctx.createLinearGradient(0, y, 0, y + h);
        grad.addColorStop(0, a);
        grad.addColorStop(1, b);
        pixel(0, y, W, h, grad);
    }
    function cloud(x, y, scale, night) {
        for (let i = -25; i < 26; i++) {
            const p = i;
            const v = round(
                scale *
                    Math.max(
                        1,
                        Math.sqrt(Math.max(0, 185 - p * p)),
                        Math.sqrt(Math.max(0, 84 - (p - 11) ** 2)),
                        Math.sqrt(Math.max(0, 64 - (p + 16) ** 2)),
                    ),
            );
            pixel(x + i, y - v, 1, v, night ? "#506695" : "#fffef5");
            pixel(
                x + i,
                y - Math.max(1, Math.floor(v * 0.46 + sin(i * 0.5))),
                1,
                Math.max(1, Math.floor(v * 0.46 + sin(i * 0.5))),
                night ? "#354f7b" : "#c8e4ef",
            );
        }
    }
    function paint(t, pan, horizon, night) {
        ramp(0, horizon, night ? "#162952" : "#349ad5", night ? "#728abc" : "#fff2d6");
        if (night) {
            for (const [x, y] of stars) {
                ctx.globalAlpha = 0.66 + 0.3 * Math.sin(x + y + 1.4 * t);
                pixel(x + pan, y, x % 9 === 0 ? 2 : 1, 1, "#fffaef");
            }
            ctx.globalAlpha = 1;
            if (!west) {
                for (let j = -6; j <= 6; j++)
                    for (let i = -6; i <= 6; i++)
                        if (i * i + j * j <= 38 && (i - 2.8) ** 2 + (j + 2) ** 2 > 35)
                            pixel(124 + pan + i, 12 + j, 1, 1, "#ffedbf");
            }
        }
        const wind = pan + Math.sin(t * 0.053) * 9;
        cloud((west ? 74 : 21) + wind, west ? 34 : 26, 1.28, night);
        cloud((west ? 1 : 146) + wind, 38, 0.72, night);
        pixel(63 + wind, 19, 22, 1, night ? "#82a2c1" : "#f7f6ef");
        pixel(67 + wind, 18, 9, 1, night ? "#7397b3" : "#f7f6ef");
        const sea = night ? "#416591" : "#73d4db";
        ramp(horizon, H - horizon, sea, night ? "#113852" : "#22839c");
        for (let x = 0; x < W; x++) {
            const s = x - pan * 1.8 + (west ? 84 : 0);
            const h = round(
                6 + 3 * sin(s * 0.082) + 1.7 * cos(s * 0.229) + 2.5 * sin(0.14 * s) + sin(0.68 * s),
            );
            pixel(x, horizon - Math.max(0, h), 1, Math.max(h, 1), night ? "#354d75" : "#86bacb");
        }
        for (let n = 0; n < 106; n++) {
            const x = (n * 47) % W,
                y = (n * 13) % 37;
            const k = sin(t * 1.4 + n);
            pixel(
                x + 1.75 * k,
                horizon + y,
                round(3.5 + k * 2),
                1,
                night ? (k > 0.86 ? "#93b9d6" : "#3d6892") : k > 0.88 ? "#eafff6" : "#84d5db",
            );
        }
        const coast = round(pan * 2.6) + (west ? 6 : W - 10);
        for (let i = -35; i < 40; i++) {
            const h = round(17 - Math.abs(i) * 0.57 + sin(0.45 * i) * 1.5);
            if (h < 0) continue;
            pixel(coast + i, horizon - h, 1, h + 4, night ? "#1c354e" : "#386f77");
            pixel(coast + i, horizon - h, 1, 3, night ? "#29475f" : "#639c83");
            if (i % 5 === 0 && h > 5) {
                pixel(coast + i, horizon - 4, 3, 3, night ? "#ffdc86" : "#fff1ca");
                pixel(coast + i, horizon - 5, 3, 1, night ? "#41516b" : "#b96642");
            }
        }
        if (!west) {
            const x = coast - 16,
                y = horizon - 17;
            pixel(x - 2, y + 4, 5, 10, "#fff2d1");
            pixel(x - 1, y + 1, 3, 4, "#fff7e5");
            pixel(x - 2, y + 6, 5, 3, "#ae583f");
            pixel(x - 3, y, 7, 2, "#374760");
            pixel(x - 1, y - 2, 3, 2, "#374760");
            if (night) pixel(x - 2, y + 2, 5, 2, "#ffbe59");
        }
        const boat = round((west ? 52 : 115) + pan * 2 + sin(t * 0.088) * 15),
            y = horizon + 9 + round(0.6 * cos(t * 1.4));
        pixel(boat - 6, y, 13, 2, night ? "#1c3242" : "#895942");
        for (let i = 0; i < 11; i++)
            pixel(
                boat - Math.floor(i * 0.5),
                y - 12 + i,
                1 + Math.floor(i * 0.5),
                1,
                night ? "#c2cfdf" : "#fffdea",
            );
        for (let i = 0; i < 8; i++)
            pixel(boat + 2, y - 9 + i, 1 + Math.floor(i * 0.45), 1, night ? "#91a5bb" : "#fbe3ab");
        for (let i = 0; i < 3; i++)
            pixel(boat - 5 + sin(t + i * 3) * 2, y + 3 + i * 2, 9 - 2 * i, 1, night ? "#7194bf" : "#fff8ed");
    }
    // A second surface lets us dissolve between the two palettes without
    // redrawing the sky per fragment or lighting the painted scenery twice.
    let cacheKey = "";
    const layer = document.createElement("canvas");
    layer.width = W;
    layer.height = H;
    const copy = layer.getContext("2d");
    return (time, dusk, angle, pitch) => {
        const t = Math.floor(time * 12) / 12;
        const shift = round(8 * (angle - 0.64));
        const horizon = round(48 - 11 * (pitch - 0.54));
        const key = [t, shift, horizon, Math.round(dusk * 80)].join("/");
        if (key === cacheKey) return;
        cacheKey = key;
        if (dusk < 0.994) paint(t, shift, horizon, false);
        if (dusk > 0.006) {
            if (dusk < 0.994) copy.drawImage(canvas, 0, 0);
            paint(t, shift, horizon, true);
            if (dusk < 0.994) {
                ctx.globalAlpha = 1 - dusk;
                ctx.drawImage(layer, 0, 0);
                ctx.globalAlpha = 1;
            }
        }
        map.needsUpdate = true;
    };
}
