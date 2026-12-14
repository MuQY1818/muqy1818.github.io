import * as T from "./vendor/three.module.min.js";

// Bake the nearest shoreline once, including the detached rocks. Distances
// beyond eight voxels do not affect the foam.
function coastMap(land, width, depth) {
    const field = new Uint8Array(land.length).fill(255);
    for (let i = 0; i < land.length; i++) {
        if (!land[i]) continue;
        field[i] = 0;
        if (land[i - 1] && land[i + 1] && land[i - width] && land[i + width]) continue;
        const x = i % width,
            z = Math.floor(i / width);
        for (let b = Math.max(0, z - 8); b <= Math.min(depth - 1, z + 8); b++) {
            for (let a = Math.max(0, x - 8); a <= Math.min(width - 1, x + 8); a++) {
                const j = b * width + a;
                const d = 32 * Math.sqrt((a - x) ** 2 + (b - z) ** 2);
                if (d < field[j]) field[j] = d;
            }
        }
    }
    const map = new T.DataTexture(field, width, depth, T.RedFormat);
    map.minFilter = map.magFilter = T.LinearFilter;
    map.needsUpdate = true;
    return map;
}

export function seaSurface(scene, shore) {
    const uniforms = {
        coast: { value: coastMap(shore, 102, 96) },
        eye: { value: new T.Vector2() },
        tide: { value: 0 },
        dusk: { value: 0 },
        reach: { value: 0 },
    };
    const material = new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `
            varying vec2 sea;
            void main() {
                sea = vec2(position.x, -position.y);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }
        `,
        fragmentShader: `
            uniform sampler2D coast;
            uniform vec2 eye;
            uniform float tide, dusk, reach;
            varying vec2 sea;
            void main() {
                // Half-voxel steps keep wave crests aligned with the model.
                vec2 p = (floor(sea * 2.) + .5) * .5;
                float dist = texture2D(coast, p / vec2(102.,96.) + .5).r * 8.;
                float wave = sin(.47*p.x + .51*p.y + tide*.83) + sin(.19*p.x - .77*p.y + tide);
                float ruffle = sin(p.y*2.74 + wave + tide*.52) * sin(p.x*.62 + wave*.7);
                float breaker = dist + wave*.48 + ruffle*.25;
                float crest = smoothstep(.73,1.,sin(breaker*1.8 + tide*1.65));
                float foam = (1.-smoothstep(.45,4.6,dist)) * (.34+crest*.66) * (.72 + ruffle*.28);
                float breeze = smoothstep(.18,1.,ruffle) * (.55+.45*sin(p.x*.24 + p.y*.23 + tide*.42));
                float ripple = abs(length((p-vec2(14.5,36.)) * vec2(1.,.57)) - 3.65 - .44*wave);
                float wake = (1.-smoothstep(.0,.68,ripple)) * (.52+.42*ruffle);
                float bright = foam*.68 + breeze*.29 + wake*.46;

                // The lamp reflects along the viewing direction. Break up
                // the warm column into short slivers as the water moves.
                vec2 pier = p - vec2(5.5,38.5);
                float across = dot(pier, vec2(eye.y,-eye.x)) + .9*wave;
                float along = dot(pier,eye);
                float glow = (1.-smoothstep(.0,3.7,abs(across))) *
                    (1.-smoothstep(.0,8.,abs(along-reach))) * (.52+.46*ruffle) * dusk;
                vec3 sky = mix(vec3(.80,1.,.95), vec3(.34,.72,.93), dusk);
                vec3 color = mix(sky,vec3(1.,.58,.18),glow/max(.0001,glow+bright));
                gl_FragColor = vec4(color,min(.94,bright*(1.-.32*dusk)+glow));
                #include <colorspace_fragment>
            }
        `,
    });
    const plane = new T.Mesh(new T.PlaneGeometry(102, 96), material);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = 0.025;
    scene.add(plane);
    return (t, dusk, angle, pitch) => {
        uniforms.tide.value = t;
        uniforms.dusk.value = dusk;
        uniforms.eye.value.set(Math.sin(angle), Math.cos(angle));
        uniforms.reach.value = Math.min(8, 5.5 / Math.tan(pitch));
    };
}
