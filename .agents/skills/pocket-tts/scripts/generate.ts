import { execFile } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname } from 'node:path';
import { promisify } from 'node:util';
import { parseArgs } from 'node:util';

const execFileAsync = promisify(execFile);

const DEFAULT_ORIGIN = process.env.POCKET_TTS_URL ?? 'http://local.devbox.imgplex.io:8000';
const DEFAULT_VOICE = 'alba';

type ManifestEntry = {
  id?: string;
  out: string;
  text: string;
  voice?: string;
};

type SynthesisResult = {
  id?: string;
  out: string;
  voice: string;
  durationSeconds: number;
  bytes: number;
};

function wavDurationSeconds(wav: Buffer): number {
  if (wav.length < 44 || wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Pocket TTS response is not a valid WAV file.');
  }
  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;
  while (offset + 8 <= wav.length) {
    const chunkId = wav.toString('ascii', offset, offset + 4);
    const chunkSize = wav.readUInt32LE(offset + 4);
    if (chunkId === 'fmt ' && offset + 8 + 16 <= wav.length) {
      byteRate = wav.readUInt32LE(offset + 16);
    } else if (chunkId === 'data') {
      // Streaming WAV responses may carry placeholder 0xFFFFFFFF data size; fall back to remaining buffer.
      dataSize = chunkSize === 0xffffffff || offset + 8 + chunkSize > wav.length
        ? wav.length - (offset + 8)
        : chunkSize;
      break;
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }
  if (!byteRate || !dataSize) {
    // Fallback for standard 24 kHz 16-bit mono PCM (48,000 bytes/sec).
    return Number(((wav.length - 44) / 48000).toFixed(2));
  }
  return Number((dataSize / byteRate).toFixed(2));
}

async function checkHealth(origin: string) {
  const res = await fetch(new URL('/health', origin), { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Health check failed: HTTP ${res.status}`);
  return res.json();
}

async function synthesizeClip(
  origin: string,
  entry: ManifestEntry,
  defaultVoice: string,
  overwrite: boolean,
): Promise<SynthesisResult> {
  const voice = (entry.voice ?? defaultVoice).trim() || DEFAULT_VOICE;
  const text = entry.text.trim();
  if (!text) throw new Error(`Empty text for output ${entry.out}`);

  const ext = extname(entry.out).toLowerCase();
  if (!['.wav', '.mp3', '.m4a', '.ogg'].includes(ext)) {
    throw new Error(`Unsupported output extension "${ext}". Use .wav, .mp3, .m4a, or .ogg.`);
  }

  const form = new FormData();
  form.set('text', text);
  form.set('voice_url', voice);

  const res = await fetch(new URL('/tts', origin), {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`/tts failed (HTTP ${res.status}): ${detail.slice(0, 300)}`);
  }

  const wav = Buffer.from(await res.arrayBuffer());
  const durationSeconds = wavDurationSeconds(wav);
  await mkdir(dirname(entry.out), { recursive: true });

  const flag = overwrite ? 'w' : 'wx';
  if (ext === '.wav') {
    await writeFile(entry.out, wav, { flag });
    return { id: entry.id, out: entry.out, voice, durationSeconds, bytes: wav.length };
  }

  // Transcode 24 kHz mono WAV to compact web audio using ffmpeg.
  const tmpWav = `${entry.out}.tmp.wav`;
  await writeFile(tmpWav, wav);
  try {
    const codecArgs =
      ext === '.mp3'
        ? ['-c:a', 'libmp3lame', '-b:a', '96k']
        : ext === '.m4a'
          ? ['-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart']
          : ['-c:a', 'libopus', '-b:a', '64k'];

    await execFileAsync('ffmpeg', [
      overwrite ? '-y' : '-n',
      '-v',
      'error',
      '-i',
      tmpWav,
      '-ac',
      '1',
      '-ar',
      '24000',
      ...codecArgs,
      entry.out,
    ]);
  } finally {
    await rm(tmpWav, { force: true });
  }

  const finalBuf = await readFile(entry.out);
  return { id: entry.id, out: entry.out, voice, durationSeconds, bytes: finalBuf.length };
}

async function main() {
  const { values, positionals } = parseArgs({
    options: {
      out: { type: 'string' },
      voice: { type: 'string', default: DEFAULT_VOICE },
      manifest: { type: 'string' },
      origin: { type: 'string', default: DEFAULT_ORIGIN },
      overwrite: { type: 'boolean', default: false },
      health: { type: 'boolean', default: false },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
    allowPositionals: true,
  });

  const usage = [
    'Usage:',
    '  node generate.ts --out <file.wav|mp3|m4a> [--voice alba] [--overwrite] -- "<text>"',
    '  node generate.ts --manifest <clips.json> [--voice alba] [--overwrite] [--json]',
    '  node generate.ts --health',
  ].join('\n');

  if (values.help) {
    console.log(usage);
    return;
  }

  const origin = values.origin!;
  if (values.health) {
    console.log(JSON.stringify(await checkHealth(origin), null, 2));
    return;
  }

  let entries: ManifestEntry[];
  if (values.manifest) {
    const raw = JSON.parse(await readFile(values.manifest, 'utf8'));
    if (!Array.isArray(raw)) throw new Error('Manifest must be a JSON array of { out, text, voice? } objects.');
    entries = raw;
  } else {
    const text = positionals.join(' ').trim();
    if (!values.out || !text) throw new Error(usage);
    entries = [{ out: values.out, text, voice: values.voice }];
  }

  const results: SynthesisResult[] = [];
  for (const entry of entries) {
    const result = await synthesizeClip(origin, entry, values.voice!, values.overwrite!);
    results.push(result);
    if (!values.json) {
      console.log(`${result.out} (${result.voice}, ${result.durationSeconds}s, ${result.bytes} bytes)`);
    }
  }

  if (values.json) {
    console.log(JSON.stringify(results, null, 2));
  }
}

try {
  await main();
} catch (error) {
  console.error(`Pocket TTS: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
