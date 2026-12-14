// 9 × 5 views from the island camera, ordered left to right over a 40° arc.
(() => {
    const model = document.querySelector(".studio-link .miniature");
    if (!model) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const center = 22;
    let target = center, lead = center, frame = center, last = 0, pending = null;

    function draw(now) {
        // Ease both ends of the movement, independent of the display refresh rate.
        const dt = Math.max(0, Math.min(now - last, 50));
        last = now;
        const ease = 1 - Math.exp(-dt / (target === center ? 58 : 40));
        lead += (target - lead) * ease;
        frame += (lead - frame) * ease;
        if (Math.abs(lead - target) + Math.abs(frame - target) < 0.05) {
            frame = lead = target;
            pending = null;
        } else {
            pending = requestAnimationFrame(draw);
        }
        const i = Math.round(frame);
        model.style.backgroundPosition = (i % 9) * 12.5 + "% " + Math.floor(i / 9) * 25 + "%";
    }

    function turn(next) {
        target = next;
        if (pending !== null || frame === target) return;
        last = performance.now();
        pending = requestAnimationFrame(draw);
    }

    model.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch" || motion.matches) return;
        const rect = model.getBoundingClientRect();
        const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        turn(Math.round(x * 2 * center));
    });
    model.addEventListener("pointerleave", () => turn(center));
    model.addEventListener("pointercancel", () => turn(center));
    motion.addEventListener("change", () => {
        if (pending !== null) cancelAnimationFrame(pending);
        pending = null;
        frame = lead = target = center;
        model.style.removeProperty("background-position");
    });
})();
