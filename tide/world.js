import * as T from "./vendor/three.module.min.js";
import { lanterns } from "./lanterns.js";
import { ocean } from "./sea.js";
import { group, railway, glow } from "./rail.js";
import { coastline, stops } from "./stops.js";

export async function create(canvas, pose) {
    const renderer = new T.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
    });
    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(53, 1, 0.08, 465);
    const touch = matchMedia("(pointer:coarse)").matches;
    const loader = new T.TextureLoader();
    const resources = {
        summer: "art/summer.webp",
        night: "art/night.webp",
        island: "art/light.webp",
        traveler: "art/traveler.webp",
        cosmos: "art/cosmos.webp",
        workshop: "art/workshop.webp",
        robostream: "../static/assets/img/Papers/thumbs/robostream.jpg",
        chainvla: "../static/assets/img/Papers/thumbs/chainvla_video.jpg",
        mind2act: "../static/assets/img/Papers/thumbs/mind2act.jpg",
    };
    const art = {};
    await Promise.all(
        Object.entries(resources).map(async ([k, url]) => {
            const texture = await loader.loadAsync(url);
            if (k !== "summer" && k !== "night") texture.colorSpace = T.SRGBColorSpace;
            texture.anisotropy = 4;
            art[k] = texture;
        }),
    );
    const sea = ocean(scene, art, touch);
    const hemi = new T.HemisphereLight(0xfff0fc, 0x847dce, 1.65);
    const sun = new T.DirectionalLight(0xffbc80, 2.7);
    sun.position.set(3, 3, -5);
    scene.add(hemi, sun);
    scene.fog = new T.FogExp2(0xc0bcc1, 0.012);
    const train = railway(scene);
    const coast = coastline(scene, art);
    const festival = lanterns(scene, stops[3]);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) coast.films.forEach((set) => set(false));
    });
    const lights = glow(scene, 22, 9, -140, 56, 0xff991f, 0.26);
    const particles = fireflies(scene);
    const gulls = birds(scene);
    const sizes = new T.Vector2();
    const twilight = new T.Color(0x677898);
    function resize() {
        const { clientWidth: w, clientHeight: h } = canvas;
        const dpr = Math.min(devicePixelRatio, 2, Math.sqrt((touch ? 1600000 : 3100000) / (w * h)));
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
        renderer.getDrawingBufferSize(sizes);
        sea.resize(sizes.x, sizes.y);
        cam.aspect = w / h;
    }
    resize();
    const ray = new T.Raycaster();
    const plane = new T.Plane(new T.Vector3(0, 1, 0), 0);

    function ripple(u, v) {
        ray.setFromCamera({ x: u * 2 - 1, y: 1 - v * 2 }, cam);
        if (pose.station === 3) {
            const aim = ray.ray.at(6, new T.Vector3());
            festival.launch(T.MathUtils.clamp(aim.x - stops[3], -4, 4), pose.t);
        }
        if (pose.station === 2) {
            const hit = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 0, 1), -1.73), new T.Vector3());
            if (hit) coast.reach(hit.x - stops[2], hit.y, pose.t);
        }
        if (pose.station === 1) {
            const card = ray.intersectObjects(coast.photos, false)[0];
            if (card) return card.object.userData.story;
        }
        const p = ray.ray.intersectPlane(plane, new T.Vector3());
        if (p) sea.ripple(p.x, p.z);
        else sea.wish(ray.ray.direction);
    }
    function draw() {
        const { t, station, slide, pan, tilt, zoom, paused } = pose;
        const index = Math.min(2, Math.floor(station)),
            k = station - index;
        const mix = (a, b) => a + (b - a) * k;
        const at = (arr) => mix(arr[index], arr[index + 1]);
        const narrow = Math.max(0, Math.min(1, (1.15 - cam.aspect) * 1.5));
        const x = at(stops);
        const dusk = at([0, 0.38, 0.78, 1]);
        const z = at([11.6, 12.35, 11.05, 12.9]) + narrow * at([1.62, 8.1, 3.4, 5.55]) + slide * 3.3;
        const y = at([3.19, 3.14, 3.4, 3.08]) + slide * 2.3 + 0.032 * Math.sin(t * 0.4);
        const cx = x + at([-1.24 * narrow, 0, 0, 0]);
        cam.position.set(cx + pan * 2.9, y + tilt * 0.86, z + zoom);
        cam.fov = 54.5 + narrow * 9 + 4.3 * slide;
        cam.updateProjectionMatrix();
        cam.lookAt(cx + pan * 5.8 + slide * 1.2, y + 0.83 + tilt * 2.85 - slide * 1.72, 0);
        scene.fog.color.set(0xf2c8ab).lerp(twilight, dusk);
        hemi.intensity = 1.85 - 0.7 * dusk;
        sun.intensity = 2.28 - 1.4 * dusk;
        lights.position.x = x + 21;
        lights.material.opacity = (1 - dusk) * 0.29;
        train(t, x);
        coast.update(t, x, paused, narrow);
        particles(t, x);
        gulls(t, x);
        festival.update(t, x);
        sea.render(renderer, cam, t, dusk);
    }
    function capture() {
        draw();
        canvas.toBlob((blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "tidal-line-" + (Math.round(pose.station) + 1) + ".png";
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 30000);
        });
    }
    return { draw, ripple, resize, capture };
}

function fireflies(scene) {
    const n = 89;
    const pos = new Float32Array(n * 3);
    let seed = 1381;
    function rand() {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    }
    for (let i = 0; i < n; i++) {
        pos[i * 3] = rand() * 30 - 15;
        pos[i * 3 + 1] = rand() ** 2 * 8 + 0.22;
        pos[i * 3 + 2] = rand() * 18 - 10;
    }
    const points = new T.BufferGeometry();
    points.setAttribute("position", new T.BufferAttribute(pos, 3));
    const m = new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        uniforms: { t: { value: 0 }, travel: { value: 0 } },
        vertexShader: `
        uniform float t,travel;
        varying float pulse;
        void main(){
            vec3 p=position;
            p.x=mod(p.x+15.+t*.18-travel,30.)-15.+travel;
            p.y+=.25*sin(t*.61+p.x)+.15*sin(t*.3+p.z*5.);
            pulse=pow(.5+.5*sin(t*1.2+p.z*7.),3.);
            vec4 view=modelViewMatrix*vec4(p,1.);
            gl_Position=projectionMatrix*view;
            gl_PointSize=clamp(132./-view.z,2.,42.)*(.51+pulse*.6);
        }`,
        fragmentShader: `
        varying float pulse;
        void main(){
            float d=length(gl_PointCoord-.5);
            gl_FragColor=vec4(1.,.78,.36,(exp(-d*9.)*.94+(1.-smoothstep(.03,.093,d)))*pulse);
        }`,
    });
    const obj = new T.Points(points, m);
    obj.frustumCulled = false;
    scene.add(obj);
    return (t, x) => {
        m.uniforms.t.value = t;
        m.uniforms.travel.value = x;
    };
}

function birds(scene) {
    const flock = group(scene);
    const wing = new T.BufferGeometry();
    wing.setAttribute(
        "position",
        new T.Float32BufferAttribute(
            [0, 0, 0, 0.38, 0.12, 0, 1, -0.04, 0, 0, 0, 0, 1, -0.04, 0, 0.33, 0.033, 0],
            3,
        ),
    );
    const shade = new T.MeshBasicMaterial({ color: 0x32325b, side: T.DoubleSide });
    const birds = [];
    for (let i = 0; i < 7; i++) {
        const g = group(flock, i * 1.07, Math.sin(i * 2) * 0.66, i % 3);
        g.scale.setScalar(0.24 + 0.065 * (i % 4));
        const a = new T.Mesh(wing, shade),
            b = new T.Mesh(wing, shade);
        b.scale.x = -1;
        g.add(a, b);
        birds.push([a, b]);
    }
    return (t, x) => {
        flock.position.set(x + 19 - ((t * 0.82 + 9) % 51), 9.6 + Math.sin(t * 0.43), -14);
        birds.forEach(([a, b], i) => {
            a.rotation.z = Math.sin(t * 3 + i) * 0.31 + 0.11;
            b.rotation.z = -a.rotation.z;
        });
    };
}
