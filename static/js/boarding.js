// Fly a copy of the paper ticket from its real position into a window onto the sea.
(() => {
    const ticket = document.querySelector(".ticket");
    if (!ticket || !Element.prototype.animate) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let overlay;
    const reset = () => {
        overlay?.remove();
        overlay = null;
        ticket.style.visibility = "";
    };
    addEventListener("pageshow", reset);
    addEventListener("keydown", (event) => {
        if (event.key === "Escape" && overlay) reset();
    });

    ticket.addEventListener("click", async (event) => {
        if (
            event.button ||
            event.ctrlKey ||
            event.shiftKey ||
            event.metaKey ||
            event.altKey ||
            event.defaultPrevented ||
            reduced.matches
        )
            return;
        event.preventDefault();
        if (overlay) return;
        const stage = document.createElement("div");
        overlay = stage;
        stage.className = "boarding";
        stage.setAttribute("aria-hidden", "true");
        const paper = document.createElement("div");
        paper.className = "paper";
        const scene = document.createElement("div");
        scene.className = "ocean";
        const preload = new Image();
        preload.src = new URL(
            innerWidth < innerHeight ? "art/portrait.webp" : "art/still-0.webp",
            ticket.href,
        );
        scene.style.backgroundImage = 'url("' + preload.src + '")';
        const rect = ticket.getBoundingClientRect();
        const pass = ticket.cloneNode(true);
        pass.removeAttribute("href");
        pass.style.width = rect.width + "px";
        pass.style.height = rect.height + "px";
        const prefetch = document.createElement("link");
        prefetch.rel = "prefetch";
        prefetch.href = ticket.href;
        stage.append(paper, pass, scene, prefetch);
        document.body.append(stage);
        ticket.style.visibility = "hidden";
        const scale = CSS.supports("zoom: 2")
            ? Math.min(2.35, (innerWidth * 0.84) / rect.width, (innerHeight * 0.51) / rect.height)
            : 1;
        const width = rect.width * scale,
            height = rect.height * scale;
        const left = (innerWidth - width) / 2,
            top = (innerHeight - height) / 2;
        const stub = pass.querySelector(".ticket-stub");
        // Reserve resolution for the enlarged vector artwork during compositing.
        pass.style.zoom = scale;
        pass.style.transformOrigin = "left top";
        const edge = stub.getBoundingClientRect().width;
        const inset = (x, y, end, r) => `inset(${y}px ${x + end}px ${y}px ${x}px round ${r}px)`;
        const ease = "cubic-bezier(.22,.76,.22,1)";
        function animate(node, frames, duration, delay = 0, easing = ease) {
            return node.animate(frames, { duration, delay, easing, fill: "both" });
        }
        try {
            animate(paper, [{ opacity: 0 }, { opacity: 1 }], 550);
            animate(
                pass,
                [
                    {
                        transform: `translate(${rect.left / scale}px,${rect.top / scale}px) scale(${1 / scale})`,
                    },
                    { transform: `translate(${left / scale}px,${top / scale}px) rotate(-4deg)`, offset: 0.7 },
                    { transform: `translate(${left / scale}px,${top / scale}px)` },
                ],
                840,
            );
            animate(
                pass.querySelector(".railcar"),
                [{ transform: "translateX(-22px)" }, { transform: "translateX(103px)" }],
                1500,
                0,
                "linear",
            );
            animate(
                pass.querySelector(".gulls"),
                [{ transform: "translate(0,0)" }, { transform: "translate(-26px,-13px)" }],
                1420,
            );
            animate(
                stub,
                [
                    { transform: "none", opacity: 1 },
                    { transform: "rotate(12deg)", opacity: 1, offset: 0.28 },
                    { transform: "translate(95px,100px) rotate(41deg)", opacity: 0 },
                ],
                820,
                610,
                "cubic-bezier(.45,0,.75,.5)",
            );
            // Unfold from the printed coast, preserving the paper color during the first cut.
            const reveal = animate(
                scene,
                [
                    { clipPath: inset(left, top, edge, 6), opacity: 0, filter: "saturate(.1)" },
                    {
                        clipPath: inset(left, top, edge, 6),
                        opacity: 1,
                        filter: "saturate(.35)",
                        offset: 0.22,
                    },
                    { clipPath: inset(0, 0, 0, 0), opacity: 1, filter: "saturate(1)" },
                ],
                1150,
                980,
                "cubic-bezier(.55,.02,.14,1)",
            );
            animate(pass, [{ opacity: 1 }, { opacity: 0 }], 160, 1390);
            await reveal.finished;
        } catch {
            // A canceled transition must not strand the visitor on a blank overlay.
        }
        if (stage !== overlay) return;
        location.assign(ticket.href);
    });
})();
