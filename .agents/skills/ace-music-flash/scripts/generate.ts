import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, extname } from 'node:path';
import { parseArgs } from 'node:util';

const DEFAULT_ORIGIN = process.env.ACE_MUSIC_URL ?? 'http://local.devbox.imgplex.io:23765';
const SETTLED = new Set(['complete', 'paused', 'stopped', 'failed']);

type ApiInfo = {
  readiness: string;
  busy?: boolean;
  flash_precision?: string;
  audio_device?: string;
  sampling_defaults?: Record<string, Record<string, number>>;
};

type SessionResponse = {
  id: string;
  status: string;
  options?: {
    seed?: number;
    duration?: number;
    caption?: string;
  };
};

type EventsResponse = {
  status: string;
  events: Array<{
    seq: number;
    event: string;
    status?: string;
    seed?: number;
    error?: string;
    message?: string;
    seconds?: number;
  }>;
  progress?: {
    stage?: string;
    seconds?: number;
    rendered_seconds?: number;
  };
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiJson<T>(origin: string, path: string, body?: unknown, timeoutMs = 30_000): Promise<T> {
  const res = await fetch(new URL(path, origin), {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`${path}: HTTP ${res.status} ${errBody.slice(0, 300)}`);
  }
  return res.json() as Promise<T>;
}

function validateAudioBytes(buf: Buffer, format: 'mp3' | 'wav' | 'flac') {
  if (buf.length < 128) throw new Error(`Downloaded ${format} is unexpectedly tiny (${buf.length} bytes).`);
  if (format === 'wav') {
    if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
      throw new Error('Downloaded WAV header is invalid.');
    }
  } else if (format === 'flac') {
    if (buf.toString('ascii', 0, 4) !== 'fLaC') {
      throw new Error('Downloaded FLAC header is invalid.');
    }
  } else if (format === 'mp3') {
    const isId3 = buf.toString('ascii', 0, 3) === 'ID3';
    const isFrameSync = buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
    if (!isId3 && !isFrameSync) {
      throw new Error('Downloaded MP3 header is invalid.');
    }
  }
}

async function downloadAudio(
  origin: string,
  sessionId: string,
  out: string,
  overwrite: boolean,
): Promise<{ format: 'mp3' | 'wav' | 'flac'; bytes: number }> {
  const ext = extname(out).toLowerCase().slice(1);
  if (ext !== 'mp3' && ext !== 'wav' && ext !== 'flac') {
    throw new Error(`Unsupported output format ".${ext}". Use .mp3, .wav, or .flac.`);
  }
  const res = await fetch(new URL(`/api/sessions/${sessionId}/${ext}`, origin), {
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) {
    throw new Error(`Download /api/sessions/${sessionId}/${ext} failed: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  validateAudioBytes(buf, ext);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, buf, { flag: overwrite ? 'w' : 'wx' });
  return { format: ext, bytes: buf.length };
}

async function main() {
  const { values, positionals } = parseArgs({
    options: {
      out: { type: 'string' },
      duration: { type: 'string' },
      bpm: { type: 'string' },
      key: { type: 'string' },
      time: { type: 'string' },
      seed: { type: 'string', default: '-1' },
      lyrics: { type: 'string', default: '' },
      steps: { type: 'string', default: '16' },
      cfg: { type: 'string', default: '1' },
      sampler: { type: 'string', default: 'midpoint' },
      workspace: { type: 'string', default: 'default' },
      abc: { type: 'boolean', default: false },
      overwrite: { type: 'boolean', default: false },
      info: { type: 'boolean', default: false },
      download: { type: 'string' },
      origin: { type: 'string', default: DEFAULT_ORIGIN },
      timeout: { type: 'string', default: '300' },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
    allowPositionals: true,
  });

  const usage = [
    'Usage:',
    '  node generate.ts --info',
    '  node generate.ts --out <file.mp3|wav|flac> [--duration 45] [--bpm 84] [--key "D major"] [--seed -1] [--overwrite] -- "<caption prompt>"',
    '  node generate.ts --download <session-id> --out <file.mp3|wav|flac> [--overwrite]',
  ].join('\n');

  if (values.help) {
    console.log(usage);
    return;
  }

  const origin = values.origin!;

  if (values.info) {
    const info = await apiJson<ApiInfo>(origin, '/api/info');
    console.log(JSON.stringify(info, null, 2));
    return;
  }

  if (values.download) {
    if (!values.out) throw new Error('--out is required with --download.');
    const dl = await downloadAudio(origin, values.download, values.out, values.overwrite!);
    console.log(`Downloaded ${values.download} -> ${values.out} (${dl.format}, ${dl.bytes} bytes)`);
    return;
  }

  const caption = positionals.join(' ').trim();
  if (!values.out || !caption) throw new Error(usage);

  const info = await apiJson<ApiInfo>(origin, '/api/info');
  if (info.readiness !== 'ready') {
    throw new Error(`ACE Music service is not ready (readiness=${info.readiness}).`);
  }

  const defaults = info.sampling_defaults ?? {
    plan: { temperature: 1.0, top_k: 30, top_p: 0.9, penalty: 1.0, window: 0 },
    abc: { temperature: 0.7, top_k: 30, top_p: 0.9, penalty: 1.005, window: 100 },
    music: { temperature: 1.0, top_k: 100, top_p: 0.95, penalty: 1.2, window: 50 },
  };

  // Match the exact form-flattened payload shape submitted by ACE Music's web client.
  const payload: Record<string, unknown> = {
    caption,
    lyrics: values.lyrics ?? '',
    abc: Boolean(values.abc),
    music: true,
    streaming: false,
    seed: String(values.seed ?? '-1'),
    concurrency: '1',
    duration: values.duration ? String(values.duration) : '',
    max_duration: '',
    bpm: values.bpm ? String(values.bpm) : '',
    keyscale: values.key ?? '',
    timesignature: values.time ?? '',
    sampler: values.sampler ?? 'midpoint',
    steps: String(values.steps ?? '16'),
    cfg_scale: String(values.cfg ?? '1'),
    redo: '16',
    score_batch: '4',
    batch: '1',
    workspace: values.workspace ?? 'default',
  };

  for (const stage of ['plan', 'abc', 'music'] as const) {
    const cfg = defaults[stage];
    if (!cfg) continue;
    for (const [k, v] of Object.entries(cfg)) {
      payload[`sampling.${stage}.${k}`] = String(v);
    }
  }

  const session = await apiJson<SessionResponse>(origin, '/api/sessions', payload, 30_000);
  if (!session.id) throw new Error('ACE Music did not return a session ID.');

  const deadline = Date.now() + Number(values.timeout ?? '300') * 1000;
  let cursor = 0;
  let status = session.status;
  let observedSeed = session.options?.seed;
  let lastError = '';

  while (!SETTLED.has(status)) {
    if (Date.now() > deadline) {
      throw new Error(`Timed out waiting for ACE Music session ${session.id} (status=${status}).`);
    }
    const data = await apiJson<EventsResponse>(
      origin,
      `/api/sessions/${session.id}/events?since=${cursor}&progress=1`,
      undefined,
      30_000,
    );
    status = data.status;
    for (const ev of data.events ?? []) {
      cursor = ev.seq;
      if (typeof ev.seed === 'number') observedSeed = ev.seed;
      if (ev.event === 'error' || ev.error) {
        lastError = ev.error ?? ev.message ?? JSON.stringify(ev);
      }
    }
    if (SETTLED.has(status)) break;
    await sleep(data.events.length >= 256 ? 50 : 400);
  }

  if (status !== 'complete') {
    throw new Error(`Session ${session.id} ended with status="${status}"${lastError ? `: ${lastError}` : ''}`);
  }

  const dl = await downloadAudio(origin, session.id, values.out, values.overwrite!);
  const result = {
    sessionId: session.id,
    status,
    seed: observedSeed ?? null,
    durationRequested: values.duration ? Number(values.duration) : null,
    out: values.out,
    format: dl.format,
    bytes: dl.bytes,
  };

  if (values.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`Session: ${result.sessionId}`);
    console.log(`Seed: ${result.seed}`);
    console.log(`Saved: ${result.out} (${result.format}, ${result.bytes} bytes)`);
  }
}

try {
  await main();
} catch (error) {
  console.error(`ACE Music: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
