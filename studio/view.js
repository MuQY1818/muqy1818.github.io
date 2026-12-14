import * as T from "./vendor/three.module.min.js";
import { lampLight, plinthShadow } from "./light.js?v=20261214-light";
import { seaSurface } from "./water.js?v=20261214-light";
import { terrain } from "./island.js?v=20261214-light";
import { movingParts } from "./motion.js?v=20261214-light";
import { makeRoom } from "./room.js?v=20261214-light";
import { objects } from "./objects.js";

const main = document.querySelector("main");
const canvas = main.querySelector("canvas");
const back = document.getElementById("back");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = matchMedia("(pointer: coarse)").matches;
const camera = new T.OrthographicCamera(-100, 100, 100, -100, 0.5, 660);
const clamp = T.MathUtils.clamp;
const smooth = (t) => t * t * (3 - 2 * t);
const spots = objects(
    main,
    camera,
    enter,
    () => document.getElementById("light").click(),
    () => room.pet(time),
);

function makeIsland() {
    const scene = new T.Scene();
    const { land, roof, shore } = terrain();
    scene.add(land, roof);
    const update = movingParts(scene);
    const hemi = new T.HemisphereLight(0xfffcf6, 0xe4ebef, 1.8);
    const sun = new T.DirectionalLight(0xffeed5, 2.45);
    sun.position.set(-78, 115, 49);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -85, right: 85, bottom: -85, top: 85, near: 15, far: 260 });
    sun.shadow.normalBias = 0.093;
    sun.shadow.bias = -0.00008;
    sun.shadow.camera.updateProjectionMatrix();
    const fill = new T.DirectionalLight(0xd8efff, 0.69);
    fill.position.set(30, 16, -25);
    scene.add(sun, hemi, fill);
    plinthShadow(scene, 102, 96, -7.05);
    const sea = seaSurface(scene, shore);
    const glow = lampLight(scene, [
        [5.5, 5.5, 38.5, 13, 0.73],
        [12.5, 11.5, 22.5, 12, 0.66],
        [-17.5, 24.5, 4.5, 11, 0.63],
        [21, 26, 4, 18, 0.32],
        [8, 26, 4, 14, 0.23],
        [27, 26, -4, 18, 0.3],
        [26, 26, -14, 11, 0.25],
        [12, 26, -22, 18, 0.32],
    ]);
    const lights = new T.Group();
    scene.add(lights);
    for (const [x, y, z] of [
        [12, 26, 5],
        [24, 28, -11],
        [12.5, 11.6, 22.5],
        [-8, 4, 18],
        [5.5, 5.5, 38.5],
        [-17.5, 24.5, 4.5],
    ]) {
        const lamp = new T.PointLight(0xffae53, 0, 33, 1.5);
        lamp.position.set(x, y, z);
        lights.add(lamp);
    }

    const noon = new T.Color(0xfffcf6),
        evening = new T.Color(0x83aaf2);

    return {
        scene,
        roof,
        update(time, dusk, angle, pitch) {
            hemi.color.copy(noon).lerp(evening, dusk);
            hemi.intensity = 1.8 - 0.87 * dusk;
            sun.intensity = 2.45 - 2.21 * dusk;
            fill.intensity = 0.69 + 0.28 * dusk;
            lights.children.forEach((l, i) => (l.intensity = dusk * [68, 74, 27, 10, 21, 25][i]));

            glow(dusk, angle, pitch);
            sea(time, dusk, angle, pitch);
            update(time, dusk);
        },
    };
}

const initial = { angle: 0.64, pitch: 0.54, zoom: 1 };
const current = { ...initial },
    target = { ...initial },
    outside = { ...initial };
const pointers = new Map();
let tap = null,
    renderer,
    island,
    room,
    inside = location.hash === "#room",
    passage;
let dusk = 0,
    night = false,
    last = 0,
    time = 0,
    dirty = true,
    pending = false,
    w,
    h;

function schedule() {
    if (pending || document.hidden) return;
    pending = true;
    requestAnimationFrame(render);
}
function invalidate() {
    dirty = true;
    schedule();
}
function resize() {
    w = main.clientWidth;
    h = main.clientHeight;
    if (!w || !h) return;
    if (renderer) {
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2.25, Math.sqrt(3600000 / (w * h))));
        renderer.setSize(w, h, false);
    }
    invalidate();
}
function present() {
    document.body.classList.toggle("room", inside);
    main.setAttribute("aria-label", inside ? "Island studio" : "Voxel island");
    document.title = (inside ? "Island studio" : "Voxel island") + " · Weijue Bu";
    back.href = inside ? "#" : "../";
    back.setAttribute("aria-label", inside ? "Back to the island" : "Back to Weijue Bu’s homepage");
    back.querySelector("span").textContent = inside ? "Voxel island" : "Weijue Bu";
    spots.show(inside, !!passage, !!renderer);
}
function clearPointers() {
    pointers.clear();
    tap = null;
    main.classList.remove("dragging");
    spots.hover(null);
}
function navigate(instant = false) {
    const toRoom = location.hash === "#room";
    clearPointers();
    if (spots.dialog.open) spots.dialog.close();
    if (!passage && inside === toRoom && !instant) return;
    if (!inside && !passage) Object.assign(outside, current);
    if (toRoom && renderer && !room) {
        try {
            room = makeRoom();
        } catch (e) {
            still(e);
            return;
        }
    }
    if (instant || reduce || !renderer || passage) {
        passage = null;
        inside = toRoom;
        Object.assign(current, inside || !renderer ? initial : outside);
        Object.assign(target, current);
    } else {
        passage = { last: null, elapsed: 0, toRoom, roomView: toRoom ? initial : { ...current } };
    }
    document.body.classList.toggle("transitioning", !!passage);
    present();
    invalidate();
}
function enter() {
    if (inside || passage) return;
    history.pushState({ fromIsland: true }, "", "#room");
    navigate();
}
function leave() {
    if (history.state?.fromIsland) history.back();
    else {
        history.replaceState(null, "", location.pathname + location.search);
        navigate();
    }
}
back.addEventListener("click", (e) => {
    if (!inside && !passage) return;
    e.preventDefault();
    if (!passage) leave();
});
window.addEventListener("popstate", () => navigate());
window.addEventListener("hashchange", () => {
    if (!passage) navigate();
});
window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !spots.dialog.open && inside && !passage) leave();
});

function zoom(f) {
    if (!renderer || passage) return;
    target.zoom = clamp(target.zoom * f, 0.76, inside ? 2.6 : 3.3);
    invalidate();
}
function orbit(dx, dy) {
    if (!renderer || passage) return;
    target.angle = inside ? clamp(target.angle - dx, 0.17, 1.29) : target.angle - dx;
    target.pitch = inside ? clamp(target.pitch + dy, 0.3, 1.14) : clamp(target.pitch + dy, 0.155, 1.46);
    invalidate();
}
function reset() {
    if (passage) return;
    const turn = Math.PI * 2;
    current.angle -= Math.round((current.angle - initial.angle) / turn) * turn;
    Object.assign(target, initial);
    invalidate();
}
function distance() {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
}
main.addEventListener("pointerdown", (e) => {
    if (passage || e.button !== 0) return;
    main.setPointerCapture(e.pointerId);
    const pos = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, pos);
    tap = pointers.size === 1 ? { ...pos, object: spots.pick(e) } : null;
    spots.hover(null);
});
main.addEventListener("pointermove", (e) => {
    if (passage) return;
    const prev = pointers.get(e.pointerId);
    if (!prev) {
        if (!pointers.size && e.pointerType === "mouse") spots.hover(spots.pick(e));
        return;
    }
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 6) return;
    tap = null;
    main.classList.add("dragging");
    const dist = pointers.size === 2 ? distance() : 0;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dist > 0) zoom(distance() / dist);
    else if (pointers.size === 1) orbit((e.clientX - prev.x) * 0.008, (e.clientY - prev.y) * 0.005);
});
function release(e) {
    if (!pointers.delete(e.pointerId)) return;
    const selected = tap;
    tap = null;
    if (!pointers.size) main.classList.remove("dragging");
    if (
        e.type === "pointerup" &&
        selected?.object &&
        Math.hypot(e.clientX - selected.x, e.clientY - selected.y) < 6
    )
        spots.activate(selected.object);
}
for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) main.addEventListener(name, release);
main.addEventListener("pointerleave", () => spots.hover(null));
window.addEventListener("blur", clearPointers);
main.addEventListener(
    "wheel",
    (e) => {
        if (!renderer) return;
        e.preventDefault();
        spots.hover(null);
        zoom(Math.exp(-clamp(e.deltaY, -90, 90) * 0.0018));
    },
    { passive: false },
);
document.getElementById("reset").onclick = main.ondblclick = reset;
document.getElementById("light").onclick = (e) => {
    night = !night;
    e.currentTarget.setAttribute("aria-pressed", night);
    document.body.classList.toggle("dusk", night);
    invalidate();
};
canvas.onkeydown = (e) => {
    const controls = {
        ArrowLeft: () => orbit(0.2, 0),
        ArrowRight: () => orbit(-0.2, 0),
        ArrowUp: () => orbit(0, 0.14),
        ArrowDown: () => orbit(0, -0.14),
        "+": () => zoom(1.17),
        "=": () => zoom(1.17),
        "-": () => zoom(0.85),
        Home: reset,
    };
    if (Object.hasOwn(controls, e.key)) {
        e.preventDefault();
        controls[e.key]();
    }
};

// One unit in the room is a quarter of an island voxel. Render the interior
// through a camera in its own coordinates, keeping the same projected depth.
const roomScale = 0.256;
const studioCamera = camera.clone();
const roomOrigin = new T.Vector3();
const stage = (v, a, b) => smooth(clamp((v - a) / (b - a), 0, 1));
const lerp = T.MathUtils.lerp;
function heightOfStudio(angle, pitch) {
    const depth = 45 * Math.sin(angle) + 35 * Math.cos(angle);
    const halfHeight = depth * Math.sin(pitch) + 24 * Math.cos(pitch);
    return Math.max((120 * h) / w, 114, halfHeight * 2.16);
}
function frameCamera(angle, pitch, span, x, y, z) {
    const halfWidth = (span * w) / h / 2;
    Object.assign(camera, { left: -halfWidth, right: halfWidth, top: span / 2, bottom: -span / 2, zoom: 1 });
    const r = 260 * Math.cos(pitch);
    camera.position.set(x + Math.sin(angle) * r, y + 260 * Math.sin(pitch), z + Math.cos(angle) * r);
    camera.lookAt(x, y, z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
}
function drawWorld(world, lens, angle, pitch) {
    world.update(time, dusk, angle, pitch);
    renderer.render(world.scene, lens);
}
function throughRoof(progress) {
    const end = passage.roomView;
    const delta = outside.angle - end.angle;
    const arc = Math.atan2(Math.sin(delta), Math.cos(delta));
    const pivot = stage(progress, 0, 0.48);
    const focus = stage(progress, 0, 0.66);
    // Keep window parallax continuous after any number of whole turns outside.
    const angle = end.angle + arc * (1 - pivot);
    const pitch = lerp(outside.pitch, end.pitch, pivot);
    const wide = Math.max((155 * h) / w, 149) / outside.zoom;
    const close = (roomScale * heightOfStudio(end.angle, end.pitch)) / end.zoom;
    const span = wide * Math.pow(close / wide, stage(progress, 0.015, 0.997));
    // The roof slides clear first, then the island drops below the newly exposed room.
    // At a steep pitch, a vertical lift projects to fewer pixels. Clear the
    // far corner and the wind turbine before culling the island, even in portrait.
    const vertical = Math.cos(end.pitch);
    const clearance = 48 + (76 * Math.sin(end.pitch) + close * 0.6) / vertical;
    const rise =
        stage(progress, 0.365, 0.94) * 115 + stage(progress, 0.49, 0.89) * Math.max(0, clearance - 115);
    roomOrigin.set(14, 22.07 + rise, -9);
    frameCamera(angle, pitch, span, 14 * focus, lerp(13, 22.07 + 17 * roomScale, focus) + rise, -9 * focus);
    if (progress < 0.9) {
        const lift = Math.max(135, (24 + close * 0.6) / vertical);
        island.roof.position.y = rise + stage(progress, 0.18, 0.69) * lift;
        drawWorld(island, camera, angle, pitch);
    }
    if (progress > 0.18) {
        studioCamera.copy(camera);
        studioCamera.position.sub(roomOrigin).divideScalar(roomScale);
        studioCamera.near /= roomScale;
        studioCamera.far /= roomScale;
        studioCamera.zoom = roomScale;
        studioCamera.updateProjectionMatrix();
        drawWorld(room, studioCamera, angle, pitch);
    }
}
function paint(now) {
    renderer?.clear();
    if (passage) {
        // Don't skip the lift on slow first shader compilation or after changing tabs.
        passage.elapsed += Math.min(80, now - (passage.last ?? now));
        passage.last = now;
        const t = clamp(passage.elapsed / 1120, 0, 1);
        const progress = passage.toRoom ? t : 1 - t;
        if (t < 1) {
            throughRoof(progress);
            dirty = true;
            return;
        }
        inside = passage.toRoom;
        Object.assign(current, inside ? initial : outside);
        Object.assign(target, current);
        passage = null;
        document.body.classList.remove("transitioning");
        present();
    }
    const { angle, pitch, zoom } = current;
    const span = inside ? heightOfStudio(angle, pitch) : Math.max((155 * h) / w, 149);
    frameCamera(angle, pitch, span / zoom, 0, inside ? 17 : 13, 0);
    if (renderer) {
        island.roof.position.y = 0;
        drawWorld(inside ? room : island, camera, angle, pitch);
        if (!renderer) return;
        document.body.classList.remove("static");
        document.body.classList.toggle("close-up", zoom > 1.14);
    }
    spots.position(w, h, angle);
}

function render(now) {
    pending = false;
    if (document.hidden || !w || !h) return;
    if (!dirty && now - last < 32) {
        schedule();
        return;
    }
    const dt = Math.min(0.075, (now - last) * 0.001);
    last = now;
    if (!reduce) time += dt;
    const ease = reduce ? 1 : 1 - Math.exp(-dt * 13);
    let diff = 0;
    for (const key of Object.keys(target)) {
        current[key] += (target[key] - current[key]) * ease;
        diff += Math.abs(target[key] - current[key]);
    }
    dusk += (Number(night) - dusk) * (reduce ? 1 : 1 - Math.exp(-dt * 5));
    dirty = diff > 0.0002 || Math.abs(Number(night) - dusk) > 0.001;
    try {
        paint(now);
    } catch (error) {
        still(error);
        return;
    }
    if (renderer && (!reduce || dirty)) schedule();
}
function still(error) {
    console.warn("Using the still view.", error);
    renderer = null;
    night = false;
    dusk = 0;
    document.body.classList.remove("dusk", "close-up");
    document.body.classList.add("static");
    navigate(true);
}
window.addEventListener("resize", resize);
document.addEventListener("visibilitychange", invalidate);
canvas.addEventListener("webglcontextlost", still);
try {
    renderer = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
    });
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = false;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    island = makeIsland();
    navigate(true);
} catch (e) {
    still(e);
}
resize();
