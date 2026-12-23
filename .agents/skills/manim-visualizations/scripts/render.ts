import { execFile } from 'node:child_process';
import { mkdir, readFile, stat } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { promisify } from 'node:util';
import { parseArgs } from 'node:util';

const execFileAsync = promisify(execFile);

type RenderJob = {
  file: string;
  scene: string;
  out: string;
  poster?: string;
  quality?: 'l' | 'm' | 'h';
};

const QUALITY_DIR: Record<'l' | 'm' | 'h', string> = {
  l: '480p15',
  m: '720p30',
  h: '1080p60',
};

async function probeDuration(videoPath: string): Promise<number> {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    videoPath,
  ]);
  return Number(parseFloat(stdout.trim()).toFixed(2));
}

async function renderScene(job: RenderJob, defaultQuality: 'l' | 'm' | 'h', overwrite: boolean) {
  const quality = job.quality ?? defaultQuality;
  const qualityFolder = QUALITY_DIR[quality];
  if (!qualityFolder) throw new Error(`Invalid quality "${quality}". Use l, m, or h.`);

  const manimBin = resolve('.venv/bin/manim');
  const mediaDir = resolve('.manim-cache');
  const filePath = resolve(job.file);
  const outPath = resolve(job.out);

  await mkdir(dirname(outPath), { recursive: true });
  await mkdir(mediaDir, { recursive: true });

  await execFileAsync(
    manimBin,
    ['render', `-q${quality}`, '--media_dir', mediaDir, filePath, job.scene],
    { maxBuffer: 20 * 1024 * 1024 },
  );

  const fileStem = basename(filePath).replace(/\.py$/, '');
  const rawMp4 = resolve(mediaDir, 'videos', fileStem, qualityFolder, `${job.scene}.mp4`);

  // Remux/encode with yuv420p + faststart for universal browser playback.
  await execFileAsync('ffmpeg', [
    overwrite ? '-y' : '-n',
    '-v',
    'error',
    '-i',
    rawMp4,
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '21',
    '-preset',
    'medium',
    '-movflags',
    '+faststart',
    '-an',
    outPath,
  ]);

  const durationSeconds = await probeDuration(outPath);
  const fileStat = await stat(outPath);

  if (job.poster) {
    const posterPath = resolve(job.poster);
    await mkdir(dirname(posterPath), { recursive: true });
    // Grab a crisp frame near the end of the video during the held final mathematical summary.
    const seekSec = Math.max(0.5, Number((durationSeconds - 0.6).toFixed(2)));
    await execFileAsync('ffmpeg', [
      overwrite ? '-y' : '-n',
      '-v',
      'error',
      '-ss',
      String(seekSec),
      '-i',
      outPath,
      '-frames:v',
      '1',
      posterPath,
    ]);
  }

  return {
    scene: job.scene,
    out: job.out,
    poster: job.poster ?? null,
    durationSeconds,
    bytes: fileStat.size,
  };
}

async function main() {
  const { values } = parseArgs({
    options: {
      file: { type: 'string' },
      scene: { type: 'string' },
      out: { type: 'string' },
      poster: { type: 'string' },
      quality: { type: 'string', default: 'm' },
      manifest: { type: 'string' },
      overwrite: { type: 'boolean', default: false },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
  });

  const usage = [
    'Usage:',
    '  node render.ts --file <scenes.py> --scene <SceneClass> --out <video.mp4> [--poster <img.png>] [--quality l|m|h] [--overwrite]',
    '  node render.ts --manifest <scenes.json> [--quality l|m|h] [--overwrite] [--json]',
  ].join('\n');

  if (values.help) {
    console.log(usage);
    return;
  }

  const quality = (values.quality ?? 'm') as 'l' | 'm' | 'h';
  let jobs: RenderJob[];
  if (values.manifest) {
    const raw = JSON.parse(await readFile(values.manifest, 'utf8'));
    if (!Array.isArray(raw)) throw new Error('Manifest must be a JSON array.');
    jobs = raw;
  } else {
    if (!values.file || !values.scene || !values.out) throw new Error(usage);
    jobs = [{ file: values.file, scene: values.scene, out: values.out, poster: values.poster, quality }];
  }

  const results = [];
  for (const job of jobs) {
    const res = await renderScene(job, quality, values.overwrite!);
    results.push(res);
    if (!values.json) {
      console.log(`${res.scene} -> ${res.out} (${res.durationSeconds}s, ${res.bytes} bytes)`);
    }
  }

  if (values.json) {
    console.log(JSON.stringify(results, null, 2));
  }
}

try {
  await main();
} catch (error) {
  console.error(`Manim Render: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
