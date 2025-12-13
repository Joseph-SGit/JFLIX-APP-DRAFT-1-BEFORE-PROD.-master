export const playNotificationSound = () => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const ctx = new AudioContext();
    const now = ctx.currentTime;

    const createTone = (freq, startTime, duration, vol) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = 'sine'; // Pure sine for that "Signal" / "Whistle" clean tone
        osc.frequency.setValueAtTime(freq, startTime);

        // Envelope: Quick attack, sustain, smooth release
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(vol, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        osc.start(startTime);
        osc.stop(startTime + duration);
    };

    // Samsung "Signal" -ish pattern (often a quick, pleasant rising triad or interval)
    // Simulating a "Do-mi-sol" or "Bling-bling" quick sequence
    // Note 1: E5
    createTone(659.25, now, 0.2, 0.1);
    // Note 2: G#5
    createTone(830.61, now + 0.1, 0.3, 0.08);
    // Note 3: B5 (High chime)
    createTone(987.77, now + 0.2, 0.6, 0.06);
};
