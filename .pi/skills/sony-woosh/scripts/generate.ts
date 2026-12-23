import { randomInt, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';

const origin = 'http://local.devbox.imgplex.io:7860';
const api = '/gradio_api';

type QueueEvent = {
  msg: string;
  event_id?: string;
  success?: boolean;
  output?: {
    error?: string;
    render_config?: { components: { type: string; props?: { value?: { url?: string } } }[] };
  };
};

async function main() {
  const { values, positionals } = parseArgs({
    options: {
      out: { type: 'string' },
      batch: { type: 'string', default: '1' },
      seed: { type: 'string' },
      help: { type: 'boolean' },
    },
    allowPositionals: true,
  });
  const usage = 'Usage: node generate.ts --out <file.wav> [--batch 1-8] [--seed <integer>] -- "<prompt>"';
  if (values.help) return console.log(usage);
  const out = values.out;
  const prompt = positionals[0]?.trim();
  if (!out?.endsWith('.wav') || !prompt || positionals.length !== 1) throw new Error(usage);

  const batch = Number(values.batch);
  const seed = values.seed === undefined ? randomInt(2 ** 31) : Number(values.seed);
  if (!Number.isInteger(batch) || batch < 1 || batch > 8) throw new Error('Batch size must be 1–8.');
  if (!Number.isSafeInteger(seed) || seed < 0 || seed >= 2 ** 31) throw new Error('Seed must be 0–2147483647. Omit it for a random seed.');

  const signal = AbortSignal.timeout(5 * 60_000);
  async function request(path: string, init?: RequestInit) {
    const res = await fetch(new URL(path, origin), { ...init, signal, redirect: 'error' });
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
    return res;
  }

  const session = randomUUID();
  const { event_id } = await (await request(`${api}/queue/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      // The Generate button's render event in this deployment's /config.
      fn_index: 0,
      trigger_id: 4,
      session_hash: session,
      data: [prompt, batch, 4.5, seed, 'dopri5', 0.001, 0.001],
    }),
  })).json();
  if (!event_id) throw new Error('Gradio did not return a queue event ID.');

  const events = await (await request(`${api}/queue/data?session_hash=${session}`)).text();
  const completed = events.split(/\r?\n/)
    .filter(line => line.startsWith('data:'))
    .map(line => JSON.parse(line.slice(5)) as QueueEvent)
    .find(event => event.msg === 'process_completed' && event.event_id === event_id);
  if (!completed?.success) throw new Error(completed?.output?.error || 'Woosh generation did not complete successfully.');

  // @gr.render returns audio components, not audio in the prediction data array.
  const audio = completed.output?.render_config?.components.filter(component => component.type === 'audio');
  if (audio?.length !== batch) throw new Error(`Expected ${batch} audio outputs, got ${audio?.length ?? 0}.`);
  await mkdir(dirname(out), { recursive: true });
  console.log(`Seed: ${seed}`);
  for (const [index, component] of audio.entries()) {
    const url = new URL(component.props?.value?.url ?? '', origin);
    if (url.origin !== origin || !url.pathname.startsWith(`${api}/file=/`) || !url.pathname.endsWith('.wav')) {
      throw new Error('Gradio did not return a local WAV URL.');
    }
    const wav = Buffer.from(await (await request(url.href)).arrayBuffer());
    if (wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE') {
      throw new Error('Downloaded data is not a WAV file.');
    }
    const path = batch === 1 ? out : `${out.slice(0, -4)}-${String(index + 1).padStart(2, '0')}.wav`;
    await writeFile(path, wav, { flag: 'wx' });
    console.log(path);
  }
}

try {
  await main();
} catch (error) {
  console.error(`Woosh: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
