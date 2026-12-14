import * as T from "./vendor/three.module.min.js";

// Pick the whole object, including its sides, as the camera moves.
// The projected buttons give the same controls to keyboard and touch users.
export function objects(main, camera, enter, light, pet) {
    const dialog = document.querySelector("dialog");
    const video = dialog.querySelector("video");
    const raycaster = new T.Raycaster();
    const point = new T.Vector3();
    function box(x, y, z, X, Y, Z) {
        return new T.Box3(new T.Vector3(x, y, z), new T.Vector3(X, Y, Z));
    }
    const house = {
        button: document.getElementById("enter"),
        pin: new T.Vector3(14, 26, 5),
        boxes: [
            box(1, 20, -22, 28, 32, 5),
            box(-1, 31, -24, 30, 35, 7),
            box(8, 35, -18, 26, 45, 0),
            box(12, 45, -14, 22, 49, -4),
        ],
    };
    const papers = [
        {
            id: "mind2act",
            pin: new T.Vector3(-33, 19, -15),
            boxes: [box(-41, 0, -29, -33, 30, -4)],
            description:
                "Mind2Act World tests whether a robot can reason about a task, perform the actions, and put the two together. It covers 30 simulated tasks in 180 configurations.",
            url: "https://mind2act-world.com/",
        },
        {
            id: "robostream",
            pin: new T.Vector3(-7, 19, -24),
            boxes: [box(-16, 11, -27, 2, 25, -23), box(-25, 0, -29, 11, 11, -15)],
            description:
                "How does a robot find an object that has left its view? RoboStream uses memories of earlier observations to reason about where things are and how they move.",
            url: "https://robostream123.github.io/",
        },
        {
            id: "chainvla",
            pin: new T.Vector3(27, 11, -8),
            boxes: [box(15, 0, -20, 39, 12, -4), box(17, 12, -18, 36, 23, -6)],
            description:
                "A long task takes many calls to a robot policy. ChainVLA carries the execution state from one call to the next so the robot can keep track of its progress.",
            url: "https://muqy1818.github.io/chainvla-web/",
        },
    ];
    for (const paper of papers) paper.button = main.querySelector('[data-paper="' + paper.id + '"]');
    const lamp = { boxes: [box(-28, 19, 20, -20, 25, 28), box(-25, 0, 23, -23, 19, 25)], action: light };
    const dog = { boxes: [box(-8, 1, 7, 9, 9, 18)], action: pet };
    let visible = [],
        active = null,
        opener,
        extras = [];
    function hover(object) {
        if (active === object) return;
        active?.button?.classList.remove("active");
        active = object;
        main.classList.toggle("pointing", !!object);
        object?.button?.classList.add("active");
    }
    function show(inside, hidden, live) {
        hover(null);
        visible = hidden ? [] : inside ? papers : [house];
        extras =
            inside && live && !hidden
                ? matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? [lamp]
                    : [lamp, dog]
                : [];
        for (const obj of [house, ...papers]) obj.button.hidden = !visible.includes(obj);
    }
    function position(w, h, angle) {
        // Move the entrance marker to the roof when the door is on the far side.
        if (Math.cos(angle) < 0.13) house.pin.set(17, 45, -9);
        else house.pin.set(14, 26, 5);
        for (const { pin, button } of visible) {
            const v = point.copy(pin).project(camera);
            const x = ((1 + v.x) * w) / 2,
                y = ((1 - v.y) * h) / 2;
            button.hidden = x < 0 || x > w || y < 0 || y > h;
            if (button.hidden) continue;
            button.style.left = x + "px";
            button.style.top = y + "px";
            button.classList.toggle("edge-left", x < 86);
            button.classList.toggle("edge-right", x > w - 86);
            button.classList.toggle("above", y < 102);
        }
    }
    function pick(event) {
        const target = visible.find((item) => item.button === event.target);
        if (target) return target;
        raycaster.setFromCamera(
            { x: (event.clientX / main.clientWidth) * 2 - 1, y: 1 - (event.clientY / main.clientHeight) * 2 },
            camera,
        );
        let nearest = Infinity,
            hit = null;
        for (const item of visible.concat(extras))
            for (const b of item.boxes) {
                if (!raycaster.ray.intersectBox(b, point)) continue;
                const distance = raycaster.ray.origin.distanceToSquared(point);
                if (distance < nearest) {
                    nearest = distance;
                    hit = item;
                }
            }
        return hit;
    }
    function activate(item) {
        hover(null);
        if (item === house) return enter();
        if (!item || dialog.open) return;
        if (item.action) return item.action();
        opener = item.button;
        const title = opener.getAttribute("aria-label");
        dialog.querySelector("h1").textContent = title;
        dialog.querySelector("p").textContent = item.description;
        dialog.querySelector("a").href = item.url;
        const img = item.id === "chainvla" ? "chainvla_video" : item.id;
        video.poster = "../static/assets/img/Papers/thumbs/" + img + ".jpg";
        video.src = "../static/assets/videos/" + item.id + "_thumb.mp4";
        video.setAttribute("aria-label", title + " demonstration");
        video.muted = true;
        dialog.showModal();
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) video.play().catch(() => {});
    }
    dialog.querySelector("button").onclick = () => dialog.close();
    dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
        video.pause();
        video.removeAttribute("src");
        video.load();
        if (opener && !opener.hidden) opener.focus({ preventScroll: true });
    });
    for (const obj of [house, ...papers]) {
        obj.button.addEventListener("click", (e) => {
            // Pointer gestures are resolved by main, including drags off the button.
            if (e.detail === 0) activate(obj);
        });
    }
    return { pick, hover, activate, show, position, dialog };
}
