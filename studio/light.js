import * as T from "./vendor/three.module.min.js";

let halo;
function glowTexture() {
    if (halo) return halo;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 96;
    const c = canvas.getContext("2d");
    const ramp = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    ramp.addColorStop(0, "#fff");
    ramp.addColorStop(0.24, "#ffffff70");
    ramp.addColorStop(0.57, "#ffffff24");
    ramp.addColorStop(1, "#ffffff00");
    c.fillStyle = ramp;
    c.fillRect(0, 0, 96, 96);
    halo = new T.CanvasTexture(canvas);
    return halo;
}

// Depth-tested lamp halos disappear naturally behind objects as the camera moves.
export function lampLight(parent, bulbs) {
    const sprites = bulbs.map(([x, y, z, size, strength, color = 0xffb455]) => {
        const material = new T.SpriteMaterial({
            map: glowTexture(),
            color,
            transparent: true,
            blending: T.AdditiveBlending,
            depthWrite: false,
        });
        const s = new T.Sprite(material);
        s.position.set(x, y, z);
        s.scale.set(size, size, 1);
        parent.add(s);
        return { s, strength, center: s.position.clone(), toward: size * 0.24 };
    });
    const direction = new T.Vector3();
    return (dusk, angle, pitch) => {
        direction.set(Math.sin(angle) * Math.cos(pitch), Math.sin(pitch), Math.cos(angle) * Math.cos(pitch));
        for (const { s, strength, center, toward } of sprites) {
            s.position.copy(center).addScaledVector(direction, toward);
            s.visible = dusk > 0.01;
            s.material.opacity = strength * dusk;
        }
    };
}

// One map per horizontal surface, painted once instead of per-frame SSAO.
export function contactShadows(parent, y, bounds, shadows) {
    const [cx, cz, width, depth] = bounds;
    const canvas = document.createElement("canvas");
    canvas.width = width * 6;
    canvas.height = depth * 6;
    const ctx = canvas.getContext("2d");
    ctx.scale(6, 6);
    ctx.translate(width / 2 - cx, depth / 2 - cz);
    for (const [x, z, rx, rz, strength] of shadows) {
        ctx.save();
        ctx.translate(x, z);
        ctx.scale(rx, rz);
        const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        fade.addColorStop(0, "#211725");
        fade.addColorStop(0.37, "#261827ba");
        fade.addColorStop(0.75, "#2f213535");
        fade.addColorStop(1, "#35223900");
        ctx.globalAlpha = strength;
        ctx.fillStyle = fade;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
        new T.PlaneGeometry(width, depth),
        new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, y, cz);
    parent.add(mesh);
}

// The soft plinth shadow follows the footprint even as the island turns.
export function plinthShadow(scene, width, depth, y) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 384;
    const ctx = canvas.getContext("2d");
    ctx.shadowColor = "#201925";
    ctx.shadowBlur = 14;
    // Cast onto the canvas from outside it, leaving no hard-edged stamp.
    ctx.shadowOffsetX = 400;
    ctx.fillRect(30 - 400, 30, 324, 324);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const plane = new T.Mesh(
        new T.PlaneGeometry((width * 384) / 324, (depth * 384) / 324),
        new T.MeshBasicMaterial({ map, transparent: true, opacity: 0.31, depthWrite: false }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(1.6, y, -0.2);
    scene.add(plane);
}
