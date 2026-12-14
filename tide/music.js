// A quiet pentatonic score. No recorded samples, and no sound before a gesture.
export function ambience() {
    const ctx = new AudioContext();
    const master = ctx.createGain(),
        echo = ctx.createDelay(),
        feedback = ctx.createGain();
    master.gain.value = 0.0001;
    echo.delayTime.value = 0.56;
    feedback.gain.value = 0.28;
    echo.connect(feedback);
    feedback.connect(echo);
    feedback.connect(master);
    master.connect(ctx.destination);
    let playing = false,
        sequence = 0,
        interval,
        stop = 0;
    const motifs = [
        [62, 69, 74, 78, 76, 69],
        [59, 66, 71, 74, 78, 76],
        [55, 62, 69, 71, 74, 69],
        [57, 64, 69, 76, 74, 71],
    ];
    function chime(note, at, amp, decay, attack = 0.024) {
        const frequency = 440 * 2 ** ((note - 69) / 12);
        for (const [partial, gain] of [
            [1, 1],
            [2.003, 0.24],
            [3.996, 0.058],
        ]) {
            const o = ctx.createOscillator(),
                g = ctx.createGain();
            o.frequency.value = frequency * partial;
            g.gain.setValueAtTime(0.00001, at);
            g.gain.exponentialRampToValueAtTime(amp * gain, at + attack);
            g.gain.exponentialRampToValueAtTime(0.00001, at + decay / Math.sqrt(partial));
            o.connect(g);
            g.connect(master);
            g.connect(echo);
            o.start(at);
            o.stop(at + decay + 0.05);
        }
    }
    function phrase() {
        const t = ctx.currentTime + 0.04,
            notes = motifs[(stop + sequence) % 4];
        chime(notes[0] - 12, t, 0.15, 7.8, 0.52);
        chime(notes[1] - 12, t + 0.45, 0.065, 7.2, 0.46);
        const indexes = sequence % 2 ? [3, 1, 4, 5, 2] : [1, 2, 3, 4, 2];
        indexes.forEach((i, j) => chime(notes[i], t + [0, 0.72, 1.5, 2.62, 3.04][j], 0.051, 4.9));
        sequence++;
    }
    function bell(i) {
        stop = i;
        if (!playing) return;
        const n = [74, 78, 81, 86][i];
        chime(n, ctx.currentTime, 0.095, 3.5);
        chime(n + 7, ctx.currentTime + 0.24, 0.048, 3);
    }
    function toggle(i) {
        playing = !playing;
        if (playing) {
            ctx.resume();
            stop = i;
            sequence = 0;
            master.gain.setTargetAtTime(0.61, ctx.currentTime, 0.18);
            phrase();
            interval = setInterval(phrase, 6100);
        } else {
            clearInterval(interval);
            master.gain.setTargetAtTime(0.00001, ctx.currentTime, 0.065);
        }
        return playing;
    }
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) ctx.suspend();
        else if (playing) ctx.resume();
    });
    return { bell, toggle };
}
