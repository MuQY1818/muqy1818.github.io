import { ambience } from "./music.js";
const $ = (s) => document.querySelector(s);
const body = document.body;
const stations = [
    {
        title: ["潮汐线", "The Tidal Line"],
        name: ["启程", "Depart"],
        label: ["写给来访者", "A letter to you"],
        heading: ["你好，我是卜炜珏。", "Hi, I’m Weijue."],
        text: [
            "如果能让机器人坐完这趟车，我想问它，还记不记得刚才路过的那座灯塔。\n\n我在中国矿业大学读计算机，在穹彻智能做 VLA 后训练，2027 年秋天将去复旦继续读书。这趟车沿途放着几个我一直在想的问题，也有一些我亲手做的小东西。",
            "If a robot rode this train with us, I’d ask if it remembered the lighthouse we just passed.\n\nI study computer science at CUMT and work on VLA post-training at Noematrix. In fall 2027 I’ll join Fudan TEAI. These stops trace the questions I work on and a few things I’ve built along the way.",
        ],
        links: [
            ["Weijue Bu", "../"],
            ["CV · PDF", "../static/Weijue-Bu-CV.pdf"],
        ],
    },
    {
        title: ["拾光屿", "Isle of Memory"],
        name: ["记忆", "Memory"],
        label: ["翻看记忆", "Look closer"],
        heading: ["刚才，积木在哪儿？", "Where was the block?"],
        text: [
            "把积木拿起来。再放回原处。\n\n当夹爪提起积木，桌面上就只剩下一片空白。机器人得记住几秒前它看见的东西。RoboStream 研究怎样从连续画面里保留这些线索。ChainVLA 还让下一次预测知道，上一个动作做到了哪里。",
            "Pick up a block, then put it back. Once the gripper lifts it, the tabletop is blank. The robot needs evidence from a few seconds ago.\n\nRoboStream brings earlier visual clues into the present. ChainVLA also carries the unfinished part of a movement into the next prediction.",
        ],
        links: [
            ["RoboStream · ECCV 2026", "https://robostream123.github.io/"],
            ["ChainVLA", "https://muqy1818.github.io/chainvla-web/"],
        ],
    },
    {
        title: ["回声湾", "Echo Bay"],
        name: ["行动", "Action"],
        label: ["走近机械臂", "Meet the arm"],
        heading: ["看懂了，就能做到吗？", "Knowing and doing"],
        text: [
            "一只机械臂从星星旁边擦过。它选错了目标，还是差了一点没抓住？\n\n在 Mind2Act World 里，我们把理解任务和执行动作拆开测试，再看两者如何配合。我想知道，机器人能不能从每次落空里学到下一次该怎么做。",
            "An arm reaches past a star. Did it choose the wrong target, or did the gripper miss?\n\nIn Mind2Act World we test reasoning, physical action and their combination separately. I’m interested in what a robot can learn from each missed grasp.",
        ],
        links: [
            ["Mind2Act World", "https://mind2act-world.com/"],
            ["Paper · arXiv", "https://arxiv.org/abs/2611.26444"],
        ],
    },
    {
        title: ["灯火町", "Lamplight"],
        name: ["造物", "Studio"],
        label: ["推开工坊的门", "Step inside"],
        heading: ["留一盏灯，做点东西。", "After hours"],
        text: [
            "我喜欢做自己每天用得上的工具。\n\nmacbot 把机械臂遥操作、数据采集和策略推理装进一台 MacBook。OpenYoink 则给桌面加了一小块搁板，换窗口时，手里的文件总算有个地方可放。",
            "I like making things I’ll use again tomorrow.\n\nWith macbot, I can teleoperate a robot, record demonstrations and run policies on a MacBook. OpenYoink gives me somewhere to put the files I’m carrying while I switch windows.",
        ],
        links: [
            ["macbot", "https://muqy1818.github.io/macbot/"],
            ["OpenYoink", "https://muqy1818.github.io/OpenYoink/en/"],
            ["GitHub", "https://github.com/muqy1818"],
        ],
    },
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const pose = { t: 0, station: 0, slide: 0, pan: 0, tilt: 0, zoom: 0 };
let lang = navigator.language.startsWith("zh") ? 0 : 1;
let at = 0,
    world,
    from = 0,
    begin = 0,
    duration = 0,
    paused = reduced,
    drag = null;
let targetX = 0,
    targetY = 0,
    zoom = 0,
    dirty = true,
    last = 0,
    audio = null;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const nav = [...document.querySelectorAll("[data-stop]")];
const dialog = $("#letter");
function renderLabels() {
    const s = stations[at];
    document.documentElement.lang = lang ? "en" : "zh-Hans";
    $(".titles h1").textContent = s.title[0];
    $(".subtitle").textContent = s.title[1];
    $("#story span").textContent = s.label[lang];
    $("#language").textContent = lang ? "中" : "EN";
    $("#gesture").textContent = [
        ["拖动环顾 · 轻触天空或海面", "Drag to look around · Tap sky or sea"],
        ["轻触相片 · 翻看研究", "Tap a photograph to explore"],
        ["轻触画面 · 引导机械臂", "Tap to guide the arm"],
        ["轻触画面 · 放一盏灯", "Tap to release a lantern"],
    ][at][lang];
    $("#gesture").style.opacity = world && !paused ? 1 : 0;
    $("#place").textContent = s.title[1] + "   /   " + s.title[0];
    $("#caption").textContent = s.heading[lang];
    $("#prose").textContent = s.text[lang];
    $("#more").replaceChildren(
        ...s.links.map(([label, url]) => {
            const a = document.createElement("a");
            a.textContent = label;
            a.href = url;
            a.target = "_blank";
            a.rel = "noopener";
            return a;
        }),
    );
    nav.forEach((b, i) => {
        b.textContent = stations[i].name[lang];
        if (at === i) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
    });
    for (const [id, zh, en] of [
        ["photo", "取景", "Viewfinder"],
        ["exitphoto", "退出取景", "Exit viewfinder"],
        ["snap", "保存照片", "Save image"],
        ["prev", "上一站", "Previous stop"],
        ["next", "下一站", "Next stop"],
        ["close", "关闭", "Close"],
        ["sound", "环境音乐", "Soundscape"],
        ["full", "切换全屏", "Toggle fullscreen"],
        ["pause", paused ? "播放动画" : "暂停动画", paused ? "Play motion" : "Pause motion"],
    ]) {
        const b = $("#" + id);
        b.title = lang ? en : zh;
        b.setAttribute("aria-label", b.title);
    }
    $("#pause").setAttribute("aria-pressed", paused);
    $("#pause path").setAttribute("d", paused ? "M9 6 22 14 9 22Z" : "M10 6v16m8-16v16");
    if (body.classList.contains("fallback")) {
        $("#still").style.backgroundImage =
            at === 0 && innerWidth < innerHeight
                ? "url(art/portrait.webp)"
                : "url(art/still-" + at + ".webp)";
        $("#still").style.backgroundPosition = at === 0 ? "32% center" : "center";
    }
}
function select(i) {
    if (dialog.open) dialog.close();
    if (body.classList.contains("framing")) framing(false);
    from = pose.station;
    at = (i + 4) % 4;
    duration = paused || reduced || !world ? 0 : Math.abs(from - at) ** 0.5 * 2400;
    begin = performance.now();
    targetX = targetY = zoom = 0;
    body.classList.toggle("travelling", !!duration);
    $("#gesture").style.opacity = 0;
    dirty = true;
    if (!duration) {
        pose.station = at;
        pose.slide = 0;
        document.documentElement.style.setProperty("--progress", (at * 100) / 3 + "%");
        renderLabels();
    }
    audio?.bell(at);
}
function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || dialog.open) return;
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    if (!world || (!dirty && paused && !duration)) return;
    if (!paused) pose.t += dt;
    if (duration) {
        const q = clamp((now - begin) / duration, 0, 1);
        const k = q * q * q * (q * (q * 6 - 15) + 10);
        pose.station = from + (at - from) * k;
        pose.slide = Math.sin(k * Math.PI);
        if (q === 1) {
            duration = 0;
            pose.slide = 0;
            dirty = true;
            renderLabels();
            body.classList.remove("travelling");
        }
    }
    const f = paused || reduced ? 1 : 1 - Math.exp(-dt * 6);
    pose.pan += f * (targetX - pose.pan);
    pose.tilt += f * (targetY - pose.tilt);
    pose.zoom += f * (zoom - pose.zoom);
    if (duration || dirty)
        document.documentElement.style.setProperty("--progress", (pose.station * 100) / 3 + "%");
    pose.paused = paused;
    world?.draw();
    dirty = false;
}
$("#language").onclick = () => {
    lang = 1 - lang;
    renderLabels();
};
$("#prev").onclick = () => select(at - 1);
$("#next").onclick = () => select(at + 1);
nav.forEach((b, i) => (b.onclick = () => select(i)));
$("#story").onclick = () => dialog.showModal();
$("#close").onclick = () => dialog.close();
dialog.onclick = (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dialog.close();
};
function framing(on) {
    body.classList.toggle("framing", on);
    $("#camera").hidden = !on;
    (on ? $("#snap") : $("#photo")).focus({ preventScroll: true });
}
$("#photo").onclick = () => framing(true);
$("#exitphoto").onclick = () => framing(false);
$("#snap").onclick = () => {
    world.capture();
    if (!reduced) $("#flash").animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 440 });
};
function photoLetter(i) {
    const frames = [
        [
            "RoboStream",
            "视频中的哪一帧，能告诉机器人下一步该去哪里？",
            "Which moment in a video tells the robot where to go next?",
            stations[1].links[0],
        ],
        [
            "ChainVLA",
            "积木离开桌面之后，机器人还能找到它的原位吗？",
            "Can a robot put a block back after it has left the table?",
            stations[1].links[1],
        ],
        [
            "Mind2Act World",
            "理解目标和完成动作，哪一步出了差错？",
            "Where did the mistake occur, in choosing a goal or carrying it out?",
            stations[2].links[0],
        ],
    ];
    $("#caption").textContent = frames[i][0];
    $("#prose").textContent = frames[i][1 + lang];
    const a = document.createElement("a");
    a.textContent = lang ? "View project" : "查看项目";
    a.href = frames[i][3][1];
    a.target = "_blank";
    a.rel = "noopener";
    $("#more").replaceChildren(a);
    dialog.showModal();
}
dialog.onclose = renderLabels;
$("#pause").onclick = () => {
    paused = !paused;
    renderLabels();
    dirty = true;
};
if (!document.fullscreenEnabled) $("#full").hidden = true;
$("#full").onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
if (!window.AudioContext) $("#sound").hidden = true;
$("#sound").onclick = () => {
    if (!audio) audio = ambience();
    $("#sound").setAttribute("aria-pressed", audio.toggle(at));
};
window.addEventListener("keydown", (e) => {
    if (dialog.open || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") select(at + (e.key === "ArrowRight" ? 1 : -1));
    if (e.key === "Escape") {
        if (body.classList.contains("framing")) framing(false);
        else targetX = targetY = zoom = 0;
        dirty = true;
    }
});
const view = $("#view");
view.onpointerdown = (e) => {
    if (drag || !world || duration || !e.isPrimary) return;
    view.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, px: targetX, py: targetY, id: e.pointerId };
};
view.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = (e.clientX - drag.x) / innerWidth,
        dy = (e.clientY - drag.y) / innerHeight;
    if (Math.abs(dx) + Math.abs(dy) > 0.007) {
        body.classList.add("dragging");
        $("#gesture").style.opacity = 0;
        targetX = clamp(drag.px - dx * 2, -1, 1);
        targetY = clamp(drag.py + dy * 1.6, -0.83, 0.93);
        dirty = true;
    }
};
view.onlostpointercapture = () => {
    drag = null;
    body.classList.remove("dragging");
};
view.onpointerup = (e) => {
    if (drag && drag.id === e.pointerId && !body.classList.contains("dragging")) {
        const i = world.ripple(e.clientX / innerWidth, e.clientY / innerHeight);
        if (i !== undefined && !body.classList.contains("framing")) photoLetter(i);
        dirty = true;
        audio?.bell(at);
    }
};
view.ondblclick = () => {
    targetX = targetY = zoom = 0;
    dirty = true;
};
view.onwheel = (e) => {
    zoom = clamp(zoom + e.deltaY * 0.004, -1.4, 3.2);
    dirty = true;
};
window.addEventListener("resize", () => {
    world?.resize();
    if (!world) renderLabels();
    dirty = true;
});
document.addEventListener("visibilitychange", () => {
    dirty = true;
});
renderLabels();
try {
    const module = await import("./world.js");
    world = await module.create($("#sea"), pose);
    $("#sea").addEventListener("webglcontextlost", () => {
        world = null;
        body.classList.add("fallback");
        duration = 0;
        body.classList.remove("travelling", "framing", "dragging");
        $("#camera").hidden = $("#pause").hidden = $("#photo").hidden = true;
        renderLabels();
    });
    pose.paused = paused;
    world.draw();
} catch (e) {
    console.error(e);
    world = null;
    body.classList.add("fallback");
    $("#pause").hidden = $("#photo").hidden = true;
}
renderLabels();
requestAnimationFrame(frame);
body.classList.add("ready");
