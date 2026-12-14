import * as T from "./vendor/three.module.min.js";
import { group } from "./rail.js";

// Painted silk, fading into a corona. Draw the lights on one instanced plane.
export function lanterns(scene, origin) {
    const count = 31,
        ambient = 17;
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const c = canvas.getContext("2d");
    function halo(r, gain) {
        const g = c.createRadialGradient(128, 134, 0, 128, 134, r);
        g.addColorStop(0, "rgba(255,220,133," + gain + ")");
        g.addColorStop(0.37, "rgba(255,118,34," + gain * 0.65 + ")");
        g.addColorStop(1, "rgba(255,85,18,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 256);
    }
    halo(116, 0.35);
    halo(64, 0.68);
    c.fillStyle = "#ff942e";
    c.beginPath();
    c.moveTo(93, 89);
    c.quadraticCurveTo(128, 79, 163, 89);
    c.lineTo(151, 168);
    c.quadraticCurveTo(128, 178, 105, 168);
    c.closePath();
    c.fill();
    const g = c.createLinearGradient(0, 88, 0, 166);
    g.addColorStop(0, "#f45018");
    g.addColorStop(0.5, "#ffad32");
    g.addColorStop(1, "#fff2ab");
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = "#ffed9277";
    c.lineWidth = 2;
    for (let j = 0; j < 4; j++) {
        c.beginPath();
        c.moveTo(99 + j * 19, 90);
        c.lineTo(108 + j * 13, 166);
        c.stroke();
    }
    c.fillStyle = "#fffad0";
    c.beginPath();
    c.ellipse(128, 167, 21, 6, 0, 0, Math.PI * 2);
    c.fill();
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const root = group(scene, origin);
    const fabric = new T.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        forceSinglePass: true,
        fog: false,
    });
    const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), fabric, count);
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    root.add(mesh);
    const dummy = new T.Object3D();
    let n = ambient;
    const items = Array.from({ length: count }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        return {
            x: side * (3.6 + ((i * 7.23) % 20)),
            z: -4 - ((i * 12.347) % 27),
            y: (i * 7.891) % 19,
            scale: 0.61 + ((i * 1.23) % 1.18),
        };
    });
    return {
        launch(x, t) {
            items[n] = { x, y: 1.74, z: 5.6, scale: 1.85, born: t };
            n = ((n + 1 - ambient) % (count - ambient)) + ambient;
        },
        update(t, x) {
            root.visible = Math.abs(origin - x) < 31;
            if (!root.visible) return;
            items.forEach((item, i) => {
                const manual = i >= ambient,
                    age = t - item.born;
                if (manual && (!Number.isFinite(age) || age > 17)) {
                    dummy.scale.setScalar(0);
                } else {
                    const y = manual
                        ? item.y + age * 0.88
                        : 0.46 + ((item.y + t * (0.17 + ((i * 0.039) % 0.21))) % 20);
                    const size = manual
                        ? item.scale * Math.min(1, age * 2 + 0.16, 17 - age)
                        : item.scale * Math.min(1, (y - 0.46) * 1.8, 20.46 - y);
                    const drift = manual
                        ? Math.sin(age * 0.82) * 0.56 + age * 0.18
                        : Math.sin(i * 2 + t * 0.53) * 0.55;
                    dummy.scale.setScalar(size);
                    dummy.position.set(item.x + drift, y, item.z - (manual ? age * 0.59 : 0));
                    dummy.rotation.z = 0.15 * Math.sin(t + 0.67 * i);
                }
                dummy.updateMatrix();
                mesh.setMatrixAt(i, dummy.matrix);
            });
            mesh.instanceMatrix.needsUpdate = true;
        },
    };
}
