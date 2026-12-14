import * as T from "./vendor/three.module.min.js";
import { group, build, plane, glow, deck, stationSign, wire, tex } from "./rail.js";
const indigo = 0x243b4f,
    pearl = 0xffefe0,
    brass = 0xc18a5e;
export const stops = [0, 38, 78, 121];

function flowers(g, map, x, y, z, w, phase) {
    const p = plane(g, map, x, y, z, w, w / 3, 0.22);
    p.material.color.set(0xeceaf4);
    p.material.onBeforeCompile = (shader) => {
        shader.uniforms.phase = phase;
        shader.vertexShader =
            "uniform float phase;\n" +
            shader.vertexShader.replace(
                "#include <uv_vertex>",
                `
            #include <uv_vertex>
            vMapUv.x+=.009*uv.y*uv.y*sin(phase+uv.x*12.);
        `,
            );
        shader.fragmentShader = shader.fragmentShader
            .replace(
                "#include <map_fragment>",
                "#include <map_fragment>\ndiffuseColor.a*=smoothstep(0.,0.17,vMapUv.y);",
            )
            .replace("#include <colorspace_fragment>", "gl_FragColor = sRGBTransferOETF(gl_FragColor);");
    };
    return p;
}

function lighthouse(scene, art, x, z) {
    const g = group(scene, x, 0, z);
    plane(g, art.island, 0, 3.72, 0, 15.3, 7.65, 0.11);
    const light = glow(g, 0.05, 6.18, 0.15, 4.4, 0xffcf8e);
    return (t) => {
        light.material.opacity = 0.45 + 0.74 * Math.pow(Math.max(0, Math.cos(t * 1.32)), 12);
    };
}

function start(g, art, phase) {
    deck(g, -4.61, 2.03, 3.19, 7.02, 4.7);
    const traveler = plane(g, art.traveler, -1.67, 2.52, 5.68, 3.29, 2.19, 0.16);
    traveler.rotation.y = 0.05;
    const sign = stationSign(g, -5.12, 2.03, 3.1);
    sign.rotation.y = 0.3;
    sign.scale.setScalar(0.85);
    flowers(g, art.cosmos, -5.78, 2.71, 5.15, 4.48, phase);
    flowers(g, art.cosmos, -4.08, 2.13, 6.12, 4.54, phase);
    flowers(g, art.cosmos, -3.11, 1.51, 7.07, 4.06, phase);
    flowers(g, art.cosmos, -3.55, 1.13, 7.85, 5.03, phase);

    for (const [x, z] of [
        [-1.44, 1.07],
        [-2.9, 0.97],
        [-4.6, 1.09],
    ]) {
        build(g, ({ cyl }) => {
            cyl(indigo, x, 2.38, z, 0.081, 0.88);
            cyl(brass, x, 2.81, z, 0.087, 0.045);
        });
    }
    wire(g, [-1.44, 2.71, 1.07], [-2.9, 2.71, 0.97], 0.25, 0.023);
    wire(g, [-2.9, 2.71, 0.97], [-4.6, 2.71, 1.09], 0.25, 0.023);
    return (t, paused, narrow) => {
        sign.position.x = -5.32 - narrow * 1.55;
        traveler.rotation.z = 0.002 * Math.sin(t * 1.7);
    };
}

function memories(g, art, phase, events) {
    const frames = [];
    const files = ["robostream", "chainvla", "mind2act"];
    for (let i = 0; i < 3; i++) {
        let x = [-3.28, 0, 3.28][i],
            z = i === 1 ? 2.15 : 0.24;
        const m = group(g, x, i === 1 ? 2.87 : 2.55, z);
        m.rotation.y = -x * 0.112;

        const map = art[files[i]];
        const image = plane(m, map, 0, 0.102, 0.043, 2.86, 1.608);
        events.photos.push(image);
        image.userData.story = i;
        const name = ["RoboStream", "ChainVLA", "Mind2Act World"][i];
        const print = tex(
            (c, w, h) => {
                c.fillStyle = "#453148";
                c.font = "italic 42px Georgia,serif";
                c.fillText(name, 14, 46);
            },
            640,
            66,
        );
        plane(m, print, 0, -0.86, 0.055, 2.81, 0.29);
        const video = document.createElement("video");
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        video.preload = "none";
        const url = "../static/assets/videos/" + files[i] + "_thumb.mp4";
        const texture = new T.VideoTexture(video);
        texture.colorSpace = T.SRGBColorSpace;
        let playing = false;
        video.onplaying = () => {
            image.material.map = texture;
        };
        events.films.push((active) => {
            if (active === playing) return;
            playing = active;
            if (active) {
                if (!video.src) video.src = url;
                video.play().catch(() => {
                    image.material.map = map;
                });
            } else video.pause();
        });
        build(m, ({ cube }) => {
            cube(0xfff9eb, 0, 0, 0, 3.04, 2.06, 0.07, null, true);
        });

        frames.push(m);
    }
    deck(g, -5, 1.65, 5.2, 4.5, 2.12);
    flowers(g, art.cosmos, -5.19, 2.25, 6.21, 4.77, phase);
    return (t) =>
        frames.forEach((m, i) => {
            m.position.y = (i === 1 ? 2.93 : 2.6) + 0.14 * Math.sin(t * 0.85 + i * 2);
            m.rotation.z = [-0.041, 0.012, 0.064][i] + 0.019 * Math.sin(t + i);
        });
}

function arm(g, art, phase, events) {
    deck(g, 0, 1.16, 1.7, 6.1, 2.8);
    const base = group(g, -1.48, 1.2, 1.73);
    build(base, ({ cyl }) => {
        cyl(indigo, 0, 0.09, 0, 0.79, 0.18);
        cyl(pearl, 0, 0.24, 0, 0.61, 0.24);
        cyl(0xdeae7c, 0, 0.37, 0, 0.58, 0.061, null, true);
        cyl(indigo, 0, 0.53, 0, 0.52, 0.28);
    });
    const upper = group(base, 0, 0.76),
        lower = group(upper, 0, 1.63),
        wrist = group(lower, 0, 1.89);
    function segment(m, len, r) {
        build(m, ({ cyl, cube, orb }) => {
            const side = [Math.PI / 2, 0, 0];
            cyl(indigo, 0, 0, 0, r * 1.2, r * 2.5, side);
            cyl(pearl, 0, 0, 0, r * 1.04, r * 2.65, side);
            cyl(0xe6bf91, 0, 0, r * 1.349, r * 0.73, 0.048, side, true);
            cyl(indigo, 0, 0, r * 1.42, r * 0.55, 0.069, side);
            if (len > 0) {
                cyl(pearl, 0, len * 0.5, 0, r * 0.76, len - r);
                cube(0x606581, 0, len * 0.52, r * 0.74, r * 0.77, len * 0.47, 0.038);
                cyl(indigo, 0, len * 0.78, 0, r * 0.82, 0.1);
                cyl(brass, 0, len * 0.24, 0, r * 0.81, 0.088);
                cyl(indigo, -r * 0.97, len * 0.52, 0, 0.054, len * 0.8);
                for (let i = 0; i < 3; i++)
                    orb(0xe2e6d3, 0.003, len * 0.41 + i * 0.089, r * 0.86, 0.027, true);
            }
        });
    }
    segment(upper, 1.63, 0.34);
    segment(lower, 1.89, 0.282);
    segment(wrist, 0, 0.204);
    build(wrist, ({ cube, cyl }) => {
        cyl(indigo, 0, -0.285, 0, 0.16, 0.34);
        cube(pearl, 0, -0.49, 0, 0.66, 0.18, 0.39);
        for (const s of [1, -1]) {
            cube(indigo, s * 0.272, -0.694, 0, 0.079, 0.3, 0.17);
            cube(brass, s * 0.216, -0.836, 0, 0.19, 0.049, 0.17);
        }
    });
    const star = group(wrist, 0, -1.12, 0);
    const jewel = new T.Mesh(new T.OctahedronGeometry(0.305), new T.MeshBasicMaterial({ color: 0xffefaa }));
    star.add(jewel);
    glow(star, 0, 0, 0.17, 2.45, 0xff7335);
    deck(g, 4.2, 1.61, 5.4, 3.14, 1.8);
    flowers(g, art.cosmos, 4.8, 2.12, 5.99, 5.5, phase);
    let hit = -10,
        theta1 = 0,
        theta2 = 0;
    events.reach = (x, y, t) => {
        // Solve the two-link arm in its working plane, including the gripper offset.
        const dx = x + 1.48,
            dy = y + 1.12 - 1.96;
        const len = T.MathUtils.clamp(Math.hypot(dx, dy), 1.24, 3.51);
        const angle = T.MathUtils.clamp(Math.atan2(dx, dy), -0.12, 1.89);
        const elbow = Math.acos((len * len - 1.63 ** 2 - 1.89 ** 2) / (2 * 1.63 * 1.89));
        theta1 = Math.atan2(1.89 * Math.sin(elbow), 1.63 + 1.89 * Math.cos(elbow)) - angle;
        theta2 = theta1 - elbow;
        hit = t;
    };
    const trail = new T.BufferGeometry();
    const path = new Float32Array(60 * 3);
    trail.setAttribute("position", new T.BufferAttribute(path, 3));
    const line = new T.Line(
        trail,
        new T.LineBasicMaterial({
            color: 0xffefae,
            transparent: true,
            opacity: 0.73,
            blending: T.AdditiveBlending,
        }),
    );
    line.frustumCulled = false;
    g.add(line);
    let lastT = -1;
    const head = new T.Vector3();
    return (t) => {
        const age = t - hit;
        const blend = T.MathUtils.smoothstep(age, 0, 0.52) * (1 - T.MathUtils.smoothstep(age, 2, 3.18));
        const a = T.MathUtils.lerp(0.32 + 0.26 * Math.sin(t * 0.88), theta1, blend);
        const b = T.MathUtils.lerp(-1.03 + 0.22 * Math.cos(t * 0.88), theta2, blend);
        upper.rotation.z = a;
        lower.rotation.z = b - a;
        wrist.rotation.z = -b;
        base.rotation.y = 0.45 * Math.sin(t * 0.67) * (1 - blend);
        if (g.visible && lastT !== t) {
            const point = g.worldToLocal(star.getWorldPosition(head));
            if (lastT < 0 || t - lastT > 0.33) {
                for (let i = 0; i < 60; i++) point.toArray(path, 3 * i);
            } else path.copyWithin(3, 0, path.length - 3);
            point.toArray(path, 0);
            trail.attributes.position.needsUpdate = true;
            lastT = t;
        }
        star.rotation.y = t;
        star.rotation.x = 0.3 * Math.sin(t);
    };
}

function workshop(g, art, phase) {
    deck(g, 0, 1.03, -1.04, 9, 3.65);
    plane(g, art.workshop, 0, 3.64, -1.28, 9.02, 6.01, 0.105);
    deck(g, -0.2, 1, 3.67, 1.92, 6.45);
    const lanterns = [];
    for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
            const x = s * 0.92 - 0.2,
                z = 0.65 + i * 1.89;
            build(g, ({ cyl }) => {
                cyl(indigo, x, 0.848, z, 0.083, 1.65);
                cyl(0xffc974, x, 1.74, z, 0.107, 0.24, null, true);
                cyl(indigo, x, 1.881, z, 0.14, 0.06);
            });
            lanterns.push(glow(g, x, 1.7, z + 0.11, 1.28));
            if (i > 0) wire(g, [x, 1.5, z], [x, 1.5, z - 1.89], 0.28, 0.021);
        }
        flowers(g, art.cosmos, 3.38 * s, 1.4, 0.82, 3.14, phase);
    }
    return (t) => lanterns.forEach((l, i) => (l.material.opacity = 0.73 + 0.16 * Math.sin(t * 2 + i)));
}

export function coastline(scene, art) {
    const phase = { value: 0 };
    const animate = [lighthouse(scene, art, 17.4, -20.7)];
    const events = { photos: [], films: [] };
    const locations = [start, memories, arm, workshop].map((fn, i) => {
        const g = group(scene, stops[i]);
        animate.push(fn(g, art, phase, events));
        return g;
    });
    events.update = (t, x, paused, narrow) => {
        events.films.forEach((set) => set(!paused && Math.abs(x - stops[1]) < 12 && !document.hidden));
        phase.value = t * 1.4;
        locations.forEach((g) => (g.visible = Math.abs(g.position.x - x) < 27));
        animate.forEach((fn) => fn(t, paused, narrow));
    };
    return events;
}
