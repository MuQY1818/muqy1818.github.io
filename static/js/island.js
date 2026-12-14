// 12 × 8 views cover a full turn. No animation runs between gestures.
(() => {
    const link = document.querySelector(".studio-link");
    const model = link?.querySelector(".miniature");
    if (!model) return;

    const columns = 12, rows = 8, count = columns * rows;
    let frame = 0;
    let drag = null;
    let moved = false;

    link.addEventListener("pointerdown", (event) => {
        if (!event.isPrimary || event.button !== 0) return;
        moved = false;
        if (event.target !== model) return;
        model.setPointerCapture(event.pointerId);
        drag = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            frame,
            circumference: Math.PI * model.clientWidth,
        };
    });

    model.addEventListener("pointermove", (event) => {
        if (drag?.id !== event.pointerId || !(event.buttons & 1)) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (!moved && Math.hypot(dx, dy) < 5) return;
        moved = true;
        if (event.pointerType === "touch" && Math.abs(dx) < Math.abs(dy)) return;
        const next = drag.frame + Math.round((dx * count) / drag.circumference);
        frame = ((next % count) + count) % count;
        const x = ((frame % columns) * 100) / (columns - 1);
        const y = (Math.floor(frame / columns) * 100) / (rows - 1);
        model.style.backgroundPosition = x + "% " + y + "%";
    });

    function endDrag(event) {
        if (drag?.id === event.pointerId) drag = null;
    }
    model.addEventListener("pointerup", endDrag);
    model.addEventListener("pointercancel", endDrag);
    model.addEventListener("lostpointercapture", endDrag);

    // A release can also dispatch a click. Keep keyboard activation and ordinary taps intact.
    link.addEventListener("click", (event) => {
        if (moved && event.detail > 0) event.preventDefault();
        moved = false;
    });
})();
