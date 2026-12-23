// Sons do caixa, sintetizados na hora (sem arquivos). Começam desligados.
let ctx: AudioContext | null = null;
let on = false;

export const soundOn = () => on;

export function setSound(value: boolean): void {
  on = value;
  if (!on) return;
  ctx ??= new AudioContext();
  void ctx.resume();
  play('bip');
}

function tone(type: OscillatorType, freq: number, at: number, length: number, volume: number): void {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.006);
  gain.gain.setValueAtTime(volume, at + length - 0.012);
  gain.gain.linearRampToValueAtTime(0, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length);
}

function noise(at: number, length: number, freq: number, volume: number): void {
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(at);
}

export type Sound = 'bip' | 'papel' | 'porta' | 'gaveta' | 'alerta';

export function play(sound: Sound): void {
  if (!on || !ctx) return;
  const t = ctx.currentTime + 0.01;
  if (sound === 'bip') tone('square', 2090, t, 0.085, 0.035);
  if (sound === 'alerta') [0, 0.14].forEach((d) => tone('square', 520, t + d, 0.1, 0.03));
  if (sound === 'gaveta') {
    noise(t, 0.12, 700, 0.12);
    [1568, 2093].forEach((f, i) => tone('sine', f, t + 0.05 + i * 0.08, 0.34, 0.05));
  }
  if (sound === 'papel') for (let i = 0; i < 16; i++) noise(t + i * 0.055, 0.045, 2400 + (i % 3) * 260, 0.07);
  if (sound === 'porta') for (let i = 0; i < 9; i++) noise(t + i * 0.075, 0.08, 320 + i * 26, 0.13);
}
