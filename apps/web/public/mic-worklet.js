// Runs on the audio thread: collects microphone samples into 100 ms blocks.
class MicWorklet extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(Math.round(sampleRate / 10));
    this.used = 0;
  }

  process([input]) {
    for (const sample of input[0] ?? []) {
      this.block[this.used++] = sample;
      if (this.used === this.block.length) {
        this.port.postMessage(this.block.slice());
        this.used = 0;
      }
    }
    return true;
  }
}
registerProcessor("mic-worklet", MicWorklet);
