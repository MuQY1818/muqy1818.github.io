// Forty orthographic views, rendered from the actual island. No WebGL on the homepage.
(() => {
    const link = document.querySelector(".studio-link");
    if (!link || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const model = link.querySelector(".miniature");
    let target = 0,
        frame = 0,
        id;
    function draw() {
        frame += (target - frame) * 0.17;
        const i = (Math.round(frame) + 40) % 40;
        model.style.backgroundPosition = ((i % 8) * 100) / 7 + "% " + Math.floor(i / 8) * 25 + "%";
        if (Math.abs(frame - target) > 0.05) id = requestAnimationFrame(draw);
        else id = null;
    }
    function turn(n) {
        target = n;
        if (!id) id = requestAnimationFrame(draw);
    }
    link.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        const rect = link.getBoundingClientRect();
        turn(((e.clientX - rect.left) / rect.width - 0.5) * 32);
    });
    link.addEventListener("pointerleave", () => turn(0));
    link.addEventListener("focus", () => turn(4));
    link.addEventListener("blur", () => turn(0));
})();
