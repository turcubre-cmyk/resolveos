import fs from "node:fs";
const r = await fetch(
  "https://api.elevenlabs.io/v1/text-to-speech/JBFqnCBsd6RMkjVDRZzb?output_format=pcm_16000",
  {
    method: "POST",
    headers: {
      "xi-api-key": process.env.ELEVENLABS_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: "Hi. Can you please check my reservation? The reference is R E S, two zero four one. My name is Alex Morgan.",
      model_id: "eleven_turbo_v2_5",
    }),
  },
);
if (!r.ok) throw new Error(`Test speech generation returned HTTP ${r.status}`);
const pcm = Buffer.from(await r.arrayBuffer());
const audio = Buffer.concat([
  Buffer.alloc(7 * 16000 * 2),
  pcm,
  Buffer.alloc(60 * 16000 * 2),
]);
const h = Buffer.alloc(44);
h.write("RIFF", 0);
h.writeUInt32LE(audio.length + 36, 4);
h.write("WAVE", 8);
h.write("fmt ", 12);
h.writeUInt32LE(16, 16);
h.writeUInt16LE(1, 20);
h.writeUInt16LE(1, 22);
h.writeUInt32LE(16000, 24);
h.writeUInt32LE(32000, 28);
h.writeUInt16LE(2, 32);
h.writeUInt16LE(16, 34);
h.write("data", 36);
h.writeUInt32LE(audio.length, 40);
fs.mkdirSync(".local", { recursive: true });
fs.writeFileSync(".local/voice-test.wav", Buffer.concat([h, audio]));
console.log(
  "Prepared a generated speech fixture for a real browser voice integration test.",
);
