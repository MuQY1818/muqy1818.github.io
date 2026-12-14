import * as T from "./vendor/three.module.min.js";
import { terrain } from "./island.js";
import { movingParts } from "./motion.js";

const canvas = document.querySelector("canvas");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = matchMedia("(pointer: coarse)").matches;
let stopped = false;
function init() {
    canvas.addEventListener("webglcontextlost", still);
    const renderer = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-100, 100, 100, -100, 0.5, 660);
    const island = terrain();
    scene.add(island);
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
    const ground = new T.Mesh(new T.PlaneGeometry(370, 370), new T.ShadowMaterial({ opacity: 0.12 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -7.5;
    ground.receiveShadow = true;
    scene.add(ground);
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

    const start = { angle: 0.64, pitch: 0.54, zoom: 1 },
        current = { ...start },
        target = { ...start };
    let dusk = 0,
        night = false,
        last = 0,
        time = 0,
        dirty = true,
        pending = false;
    const clamp = T.MathUtils.clamp;
    function schedule() {
        if (pending || stopped || document.hidden) return;
        pending = true;
        requestAnimationFrame(render);
    }
    function invalidate() {
        dirty = true;
        schedule();
    }
    function resize() {
        const w = canvas.clientWidth,
            h = canvas.clientHeight;
        if (!w || !h) return;
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2.25, Math.sqrt(3600000 / (w * h))));
        renderer.setSize(w, h, false);
        const span = Math.max((155 * h) / w, 149);
        const wide = (span * w) / h;
        Object.assign(camera, { left: -wide * 0.5, right: wide * 0.5, top: span * 0.5, bottom: -span * 0.5 });
        camera.updateProjectionMatrix();
        invalidate();
    }
    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", schedule);
    const pointers = new Map();
    const distance = () => {
        const [a, b] = Array.from(pointers.values());
        return Math.hypot(a.x - b.x, a.y - b.y);
    };
    function zoom(f) {
        target.zoom = clamp(target.zoom * f, 0.76, 3.3);
        invalidate();
    }
    function orbit(dx, dy) {
        target.angle -= dx;
        target.pitch = clamp(target.pitch + dy, 0.155, 1.46);
        invalidate();
    }
    canvas.addEventListener("pointerdown", (e) => {
        canvas.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    canvas.addEventListener("pointermove", (e) => {
        const prev = pointers.get(e.pointerId);
        if (!prev) return;
        const dist = pointers.size === 2 ? distance() : 0;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (dist > 0) zoom(distance() / dist);
        else orbit((e.clientX - prev.x) * 0.008, (e.clientY - prev.y) * 0.005);
    });
    canvas.addEventListener("lostpointercapture", (e) => pointers.delete(e.pointerId));
    canvas.addEventListener(
        "wheel",
        (e) => {
            e.preventDefault();
            zoom(Math.exp(-clamp(e.deltaY, -90, 90) * 0.0018));
        },
        { passive: false },
    );
    function reset() {
        const turn = Math.PI * 2;
        current.angle -= Math.round((current.angle - start.angle) / turn) * turn;
        Object.assign(target, start);
        invalidate();
    }
    document.getElementById("reset").onclick = canvas.ondblclick = reset;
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
    const noon = new T.Color(0xfffcf6),
        evening = new T.Color(0x92b0e9);
    function render(now) {
        pending = false;
        if (stopped || document.hidden) return;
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
        hemi.color.copy(noon).lerp(evening, dusk);
        hemi.intensity = 1.8 - 0.84 * dusk;
        sun.intensity = 2.45 - 2.21 * dusk;
        fill.intensity = 0.69 + 0.21 * dusk;
        lights.children.forEach((l, i) => (l.intensity = dusk * [48, 70, 17, 13, 14, 16][i]));
        const { angle, pitch } = current;
        const r = 260 * Math.cos(pitch);
        const center = 13;
        camera.position.set(Math.sin(angle) * r, center + 260 * Math.sin(pitch), Math.cos(angle) * r);
        camera.lookAt(0, center, 0);
        camera.zoom = current.zoom;
        camera.updateProjectionMatrix();
        update(time, dusk);
        try {
            renderer.render(scene, camera);
        } catch (e) {
            console.error(e);
            still();
            return;
        }
        if (stopped) return;
        document.body.classList.toggle("close-up", current.zoom > 1.14);
        document.body.classList.remove("static");
        if (!reduce || dirty) schedule();
    }
}
function still() {
    stopped = true;
    document.body.classList.remove("dusk", "close-up");
    document.body.classList.add("static");
}
try {
    init();
} catch (e) {
    console.error(e);
    still();
}
