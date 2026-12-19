export function createFlightAudio() {
  let context;
  function unlock() {
    try {
      context ||= new AudioContext();
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch {}
  }
  function tone(frequency, duration, type, gain) {
    if (!context || context.state !== 'running') return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(gain, context.currentTime);
    envelope.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(envelope);
    envelope.connect(context.destination);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  }
  return {
    unlock,
    play(event) {
      if (event.type === 'gate') tone(520 + Math.min(event.combo, 8) * 48, 0.24, 'sine', 0.09);
      else if (event.type === 'miss') tone(110, 0.42, 'sawtooth', 0.08);
      else if (event.type === 'ended') tone(82, 0.7, 'triangle', 0.08);
    },
  };
}
