import * as T from "./vendor/three.module.min.js";

// A cylindrical painting at infinity. The reflected view uses the same rays as the sky.
const skyFragment = `
varying vec3 vRay;
uniform sampler2D art, midnight;
uniform vec3 comet;
uniform float t, dusk;
const float tau = 6.2831853;
float hash(vec2 p){return fract(sin(dot(p,vec2(15.131,171.71)))*4513.348);}
void main(){
    vec3 ray=normalize(vRay);
    float az=atan(ray.x,-ray.z);
    float alt=asin(clamp(ray.y,-1.,1.));
    vec2 uv=vec2(.517+az*.514, .002+alt*1.69);
    uv.x+=.0016*sin(t*.073+uv.y*3.)*smoothstep(.08,.54,uv.y);
    vec3 paint=texture2D(art, vec2(1.-abs(1.-abs(uv.x)),clamp(uv.y,0.,1.))).rgb;
    float top=smoothstep(.78,1.13,uv.y);
    paint=mix(paint,vec3(.018,.036,.195),top);
    vec2 sun=vec2(.591,.063);
    float d=length((uv-sun)*vec2(2.48,1.));
    vec3 stars=texture2D(midnight,vec2(1.-abs(1.-abs(uv.x)),clamp(uv.y,0.,1.))).rgb;
    stars=mix(stars,vec3(.007,.021,.095),top);
    vec3 col=mix(paint,stars,smoothstep(.04,1.,dusk));
    float violet=sin(dusk*3.14159);
    // A softer shoulder at sunset, with cool ink-blue shadows at night.
    float luma=dot(col,vec3(.26,.62,.12));
    col=mix(vec3(luma),col,.67-.12*violet);
    col=col*vec3(.96,1.02,.88)+vec3(.063,.082,.084);
    col+=vec3(.094,.067,.059)*exp(-alt*5.)*(1.-dusk);
    float moonDist=length((uv-vec2(.342,.53))*vec2(3.37,1.));
    float shade=length((uv-vec2(.339,.539))*vec2(3.37,1.));
    float moon=(1.-smoothstep(.035,.037,moonDist))*smoothstep(.033,.035,shade);
    col+=vec3(.83,.91,.92)*(moon+.18*exp(-6.*moonDist))*smoothstep(.41,.89,dusk);
    col+=vec3(.27,.135,.052)*exp(-d*6.)*(1.-dusk);
    col+=vec3(.035,.055,.13)*dusk*(1.-smoothstep(0.,.65,uv.y));
    vec2 cell=vec2(az,alt)*91.;
    float key=hash(floor(cell));
    float bright=.55+.45*sin(t*1.5+key*246.);
    vec2 q=fract(cell)-.5;
    float star=(1.-smoothstep(.0,.105,length(q)))*step(.932,key)*bright;
    star*=smoothstep(.04,.55,alt)*(.38+dusk);
    col+=star*vec3(.49,.61,.70)*dusk;
    float age=t-comet.z;
    vec2 r=(uv-comet.xy)*vec2(2.46,1.)+vec2(.48,.2)*age;
    float axis=dot(r,vec2(.923,.385)), normal=dot(r,vec2(-.385,.923));
    float end=abs(normal+axis*axis*.14);
    float wake=exp(-end*350.-abs(axis)*3.6)*smoothstep(.001,.026,axis);
    float tail=exp(-end*65.-abs(axis)*6.)*smoothstep(.01,.04,axis);
    float sparkle=.006/(.002+length(r));
    col+=(vec3(.55,.82,1.)*(wake+sparkle)+vec3(.67,.63,.55)*tail)*max(0.,1.-age*.49);
    gl_FragColor=vec4(col,1.);
}`;

const seaFragment = `
uniform sampler2D skyMirror;
uniform float t, dusk;
uniform vec2 pixelSize;
uniform vec3 ring;
varying vec3 pos;
float h(vec2 p) {
    vec3 u=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    u+=dot(u,u.yzx+33.33);return fract((u.x+u.y)*u.z);
}
float n(vec2 p) {
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
}
void main(){
    vec3 eye=cameraPosition-pos;
    float depth=length(eye);
    vec2 p=pos.xz;
    float close=1.-smoothstep(9.,130.,depth);
    vec2 st=p*vec2(.71,2.75);
    float a=n(st+vec2(t*.5,t*.34));
    float b=n(st*2.1-vec2(.29,t*.64));
    float c=n(st*.39+vec2(-t*.145,t*.41));
    float wave=(a-.5)*.5+(b-.5)*.22+(c-.5)*.61;
    float dist=length(p-ring.xy), age=t-ring.z;
    float pulse=sin(dist*12.-age*18.)*exp(-4.*abs(dist-age*1.6))*max(0.,1.-age*.34);
    wave+=pulse*.6;
    vec2 uv=gl_FragCoord.xy*pixelSize;
    uv.y=1.-uv.y;
    uv+=vec2((a-b)*.007,wave*.021)*(.06+close*1.25);
    vec3 mirror=texture2D(skyMirror,clamp(uv,.001,.999)).rgb;

    float slope=abs(eye.y)/depth;
    vec3 color=mix(mirror*vec3(.85,.93,.99),vec3(.045,.151,.22),min(.69,slope*1.22));
    color+=vec3(.009,.033,.046)*close*(.28+a*.55);
    float stripe=abs(normalize(eye).x+.143+wave*.088);
    float light=exp(-stripe*24.)*(.55+.45*close)*(1.-dusk);
    color+=vec3(.84,.55,.32)*light*(.12+smoothstep(.12,.42,wave)*.88);
    float crest=smoothstep(.31,.41,wave);
    color+=vec3(.53,.87,1.)*(crest*.20+smoothstep(.91,.987,b)*.28+max(pulse,0.)*.56)*close;
    color+=vec3(.33,.68,.95)*smoothstep(.42,.52,wave)*close;
    color=mix(color,vec3(.4,.35,.62)*(.96-.48*dusk),smoothstep(175.,410.,depth));
    gl_FragColor=vec4(color,1.);
}`;

export function ocean(scene, art, mobile) {
    const comet = new T.Vector3(0, 0, -50);
    const time = { value: 0 },
        dusk = { value: 0 };
    const target = new T.WebGLRenderTarget(1, 1, { depthBuffer: true });
    const flipped = new T.PerspectiveCamera();
    const sky = new T.Mesh(
        new T.SphereGeometry(380, 48, 24),
        new T.ShaderMaterial({
            uniforms: {
                art: { value: art.summer },
                midnight: { value: art.night },
                comet: { value: comet },
                t: time,
                dusk,
            },
            vertexShader: `varying vec3 vRay;void main(){vRay=position;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
            fragmentShader: skyFragment,
            side: T.BackSide,
            depthWrite: false,
        }),
    );
    sky.renderOrder = -10;
    const pixelSize = new T.Vector2(),
        ring = new T.Vector3(0, 0, -30);
    const water = new T.Mesh(
        new T.PlaneGeometry(930, 930),
        new T.ShaderMaterial({
            uniforms: {
                skyMirror: { value: target.texture },
                t: time,
                dusk,
                pixelSize: { value: pixelSize },
                ring: { value: ring },
            },
            vertexShader: `varying vec3 pos;void main(){vec4 world=modelMatrix*vec4(position,1.);
            pos=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
            fragmentShader: seaFragment,
        }),
    );
    water.rotation.x = -Math.PI / 2;
    scene.add(water, sky);
    const dir = new T.Vector3();
    return {
        resize(w, h) {
            const scale = Math.min(mobile ? 0.55 : 0.76, 1540 / w);
            target.setSize(Math.round(w * scale), Math.round(h * scale));
            pixelSize.set(1 / w, 1 / h);
        },
        ripple(x, z) {
            ring.set(x, z, time.value);
        },
        wish(dir) {
            comet.set(0.517 + Math.atan2(dir.x, -dir.z) * 0.514, 0.002 + Math.asin(dir.y) * 1.69, time.value);
        },
        render(renderer, cam, t, night) {
            time.value = t;
            dusk.value = night;
            flipped.projectionMatrix.copy(cam.projectionMatrix);
            flipped.position.copy(cam.position);
            flipped.position.y *= -1;
            cam.getWorldDirection(dir);
            dir.y *= -1;
            flipped.lookAt(dir.add(flipped.position));
            sky.position.copy(flipped.position);
            water.visible = false;
            renderer.setRenderTarget(target);
            renderer.render(scene, flipped);
            water.visible = true;
            sky.position.copy(cam.position);
            renderer.setRenderTarget(null);
            renderer.render(scene, cam);
        },
    };
}
