/** Thunder made from noise, so there is no sound file to download. Off until you turn it on. */
export class Thunder {
    constructor() {
        this.on = false;
    }
    toggle() {
        this.on = !this.on;
        if (this.on) {
            this.audio ?? (this.audio = new AudioContext());
            this.noise ?? (this.noise = this.makeNoise(this.audio));
            void this.audio.resume();
            this.play(0.5);
        }
        else
            void this.audio?.suspend();
        return this.on;
    }
    makeNoise(audio) {
        const buffer = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
        const data = buffer.getChannelData(0);
        let level = 0;
        for (let i = 0; i < data.length; i += 1) {
            // Brown noise: every step is close to the last one, which sounds deep.
            level = (level + (Math.random() * 2 - 1) * 0.05) / 1.01;
            data[i] = level * 5;
        }
        return buffer;
    }
    play(power) {
        const { audio, noise } = this;
        if (!this.on || !audio || !noise)
            return;
        const source = new AudioBufferSourceNode(audio, { buffer: noise });
        const filter = new BiquadFilterNode(audio, { type: "lowpass", frequency: 900 * power + 200 });
        const volume = new GainNode(audio, { gain: 0 });
        const now = audio.currentTime + 0.12; // you see it before you hear it
        volume.gain.setValueAtTime(0, now);
        volume.gain.linearRampToValueAtTime(0.7 * power, now + 0.04);
        volume.gain.exponentialRampToValueAtTime(0.25 * power, now + 0.7);
        volume.gain.linearRampToValueAtTime(0.4 * power, now + 1.1);
        volume.gain.exponentialRampToValueAtTime(0.001, now + 3.6);
        filter.frequency.exponentialRampToValueAtTime(80, now + 3);
        source.connect(filter).connect(volume).connect(audio.destination);
        source.start(now);
        source.stop(now + 3.8);
    }
}
