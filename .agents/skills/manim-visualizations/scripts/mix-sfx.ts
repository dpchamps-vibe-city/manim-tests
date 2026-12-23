import { execFile } from 'node:child_process';
import { mkdir, readFile, rename, rm, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { promisify } from 'node:util';
import { parseArgs } from 'node:util';

const execFileAsync = promisify(execFile);

type SfxCue = {
  at: number;
  sfx: string;
  gain?: number;
};

type VideoMixJob = {
  video: string;
  out?: string;
  cues: SfxCue[];
};

async function probeDuration(filePath: string): Promise<number> {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    filePath,
  ]);
  return Number(parseFloat(stdout.trim()).toFixed(2));
}

async function mixVideoSfx(job: VideoMixJob) {
  const inputVideo = resolve(job.video);
  const outputVideo = resolve(job.out ?? job.video);
  const tmpOut = `${outputVideo}.sfx-tmp.mp4`;
  await mkdir(dirname(outputVideo), { recursive: true });

  const videoDuration = await probeDuration(inputVideo);
  if (!job.cues.length) {
    throw new Error(`No cues provided for ${job.video}`);
  }

  const args: string[] = ['-y', '-v', 'error', '-i', inputVideo];
  const filterParts: string[] = [];
  const mixInputs: string[] = [];

  for (let i = 0; i < job.cues.length; i++) {
    const cue = job.cues[i];
    const sfxPath = resolve(cue.sfx);
    args.push('-i', sfxPath);
    const delayMs = Math.max(0, Math.round(cue.at * 1000));
    const gain = cue.gain ?? 0.45;
    const inputIdx = i + 1;
    filterParts.push(
      `[${inputIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${gain},adelay=${delayMs}|${delayMs}[s${i}]`,
    );
    mixInputs.push(`[s${i}]`);
  }

  // Pad with full-length silence so the audio stream spans the entire video cleanly.
  filterParts.push(
    `anullsrc=r=48000:cl=stereo,atrim=duration=${videoDuration}[base]`,
  );
  filterParts.push(
    `[base]${mixInputs.join('')}amix=inputs=${mixInputs.length + 1}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.85,atrim=duration=${videoDuration}[aout]`,
  );

  args.push(
    '-filter_complex',
    filterParts.join(';'),
    '-map',
    '0:v:0',
    '-map',
    '[aout]',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-movflags',
    '+faststart',
    '-shortest',
    tmpOut,
  );

  try {
    await execFileAsync('ffmpeg', args, { maxBuffer: 20 * 1024 * 1024 });
    await rename(tmpOut, outputVideo);
  } catch (err) {
    await rm(tmpOut, { force: true });
    throw err;
  }

  const info = await stat(outputVideo);
  return {
    video: job.out ?? job.video,
    cuesMixed: job.cues.length,
    durationSeconds: videoDuration,
    bytes: info.size,
  };
}

async function main() {
  const { values } = parseArgs({
    options: {
      manifest: { type: 'string' },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
  });

  if (values.help || !values.manifest) {
    console.log('Usage: node mix-sfx.ts --manifest <sfx-cues.json> [--json]');
    return;
  }

  const jobs = JSON.parse(await readFile(values.manifest, 'utf8')) as VideoMixJob[];
  if (!Array.isArray(jobs)) throw new Error('SFX cue manifest must be a JSON array.');

  const results = [];
  for (const job of jobs) {
    const res = await mixVideoSfx(job);
    results.push(res);
    if (!values.json) {
      console.log(`${res.video}: mixed ${res.cuesMixed} SFX cues (${res.durationSeconds}s, ${res.bytes} bytes)`);
    }
  }

  if (values.json) {
    console.log(JSON.stringify(results, null, 2));
  }
}

try {
  await main();
} catch (err) {
  console.error(`Manim SFX Mix: ${err instanceof Error ? err.message : err}`);
  process.exitCode = 1;
}
