import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const ROOT_DIR = path.dirname(__filename);

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const DURATION_SECONDS = 42;
const TOTAL_FRAMES = FPS * DURATION_SECONDS; // 1260 frames

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
};

function parseArgs(argv) {
  const opts = {
    out: path.join(ROOT_DIR, 'output.mp4'),
    startFrame: 0,
    frameCount: TOTAL_FRAMES,
    workers: Math.min(3, Math.max(1, Math.floor(os.cpus().length / 2) || 1)),
    keyframes: null, // optional comma-separated timestamps for visual QA PNG output
    keyframesDir: path.join(ROOT_DIR, 'preview_frames'),
  };

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out' && argv[i + 1]) opts.out = path.resolve(argv[++i]);
    else if (arg === '--start' && argv[i + 1]) opts.startFrame = Number(argv[++i]);
    else if (arg === '--frames' && argv[i + 1]) opts.frameCount = Number(argv[++i]);
    else if (arg === '--workers' && argv[i + 1]) opts.workers = Math.max(1, Number(argv[++i]));
    else if (arg === '--keyframes' && argv[i + 1]) {
      opts.keyframes = argv[++i].split(',').map((s) => Number(s.trim()));
    } else if (arg === '--keyframes-dir' && argv[i + 1]) {
      opts.keyframesDir = path.resolve(argv[++i]);
    }
  }
  return opts;
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url, 'http://127.0.0.1');
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }
      if (relPath === '/') relPath = '/index.html';

      const safePath = path.normalize(path.join(rootDir, relPath));
      if (!safePath.startsWith(rootDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      fs.readFile(safePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end(`Not found: ${relPath}`);
          return;
        }
        const ext = path.extname(safePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-cache',
        });
        res.end(data);
      });
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/index.html` });
    });
  });
}

async function launchBrowser() {
  const launchArgs = [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--disable-dev-shm-usage',
    '--no-sandbox',
    '--hide-scrollbars',
  ];

  try {
    return await chromium.launch({
      headless: true,
      args: launchArgs,
    });
  } catch (err) {
    // Fallback to system Google Chrome if bundled Chromium was not installed locally yet
    if (process.platform === 'win32' || process.platform === 'darwin') {
      console.log('Bundled Chromium not found locally; falling back to installed Chrome channel...');
      return await chromium.launch({
        headless: true,
        channel: 'chrome',
        args: launchArgs,
      });
    }
    throw err;
  }
}

async function createRenderPage(browser, url) {
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  page.on('pageerror', (err) => {
    console.error('[PageError]', err);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error('[BrowserConsoleError]', msg.text());
    }
  });

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.__READY__ === true, null, { timeout: 90000 });

  return { context, page };
}

function spawnFfmpeg({ outPath, audioPath, startTimeSec }) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const args = [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'png',
    '-r', String(FPS),
    '-i', '-',
  ];

  const hasAudio = fs.existsSync(audioPath);
  if (hasAudio) {
    if (startTimeSec > 0) {
      args.push('-ss', startTimeSec.toFixed(4));
    }
    args.push('-i', audioPath);
  }

  args.push(
    '-c:v', 'libx264',
    '-crf', '16',
    '-preset', 'medium',
    '-pix_fmt', 'yuv420p',
    '-r', String(FPS),
    '-movflags', '+faststart'
  );

  if (hasAudio) {
    args.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
  }

  args.push(outPath);

  const proc = spawn('ffmpeg', args, {
    stdio: ['pipe', 'ignore', 'pipe'],
  });

  // Drain stderr continuously so the OS pipe buffer never fills and deadlocks stdin
  let stderrTail = '';
  proc.stderr.on('data', (chunk) => {
    stderrTail += chunk.toString();
    if (stderrTail.length > 16000) {
      stderrTail = stderrTail.slice(-16000);
    }
  });

  return {
    proc,
    hasAudio,
    getStderr: () => stderrTail,
  };
}

async function renderKeyframes(url, timestamps, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await launchBrowser();
  try {
    const worker = await createRenderPage(browser, url);
    for (const t of timestamps) {
      await worker.page.evaluate((sec) => window.setTime(sec), t);
      const fileName = `frame_${t.toFixed(2).replace('.', '_')}s.png`;
      const outPath = path.join(outDir, fileName);
      await worker.page.screenshot({
        path: outPath,
        type: 'png',
        clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT },
      });
      console.log(`Saved keyframe t=${t.toFixed(2)}s -> ${outPath}`);
    }
  } finally {
    await browser.close();
  }
}

async function main() {
  const opts = parseArgs(process.argv);
  const { server, url } = await startStaticServer(ROOT_DIR);

  try {
    if (opts.keyframes) {
      await renderKeyframes(url, opts.keyframes, opts.keyframesDir);
      return;
    }

    const audioPath = path.join(ROOT_DIR, 'audio', 'voiceover.mp3');
    const startFrame = Math.max(0, opts.startFrame);
    const endFrame = Math.min(TOTAL_FRAMES, startFrame + opts.frameCount);
    const totalToRender = endFrame - startFrame;
    const workerCount = Math.min(opts.workers, totalToRender);

    console.log(
      `Starting deterministic 3D render: ${totalToRender} frames (${WIDTH}x${HEIGHT} @ ${FPS}fps) using ${workerCount} Chromium worker(s)...`
    );
    console.log(`Audio voiceover (${audioPath}): ${fs.existsSync(audioPath) ? 'FOUND (will mux AAC 192k)' : 'NOT FOUND (video only)'}`);

    const browser = await launchBrowser();
    const workers = [];
    for (let i = 0; i < workerCount; i++) {
      workers.push(await createRenderPage(browser, url));
    }

    const { proc: ffmpeg, getStderr } = spawnFfmpeg({
      outPath: opts.out,
      audioPath,
      startTimeSec: startFrame / FPS,
    });

    let ffmpegError = null;
    ffmpeg.on('error', (err) => {
      ffmpegError = err;
    });

    const tStart = Date.now();

    try {
      for (let batchStart = startFrame; batchStart < endFrame; batchStart += workerCount) {
        const batchSize = Math.min(workerCount, endFrame - batchStart);

        // Render batchSize consecutive frames concurrently across isolated SwiftShader workers
        const pngBuffers = await Promise.all(
          Array.from({ length: batchSize }, async (_, idx) => {
            const frameIndex = batchStart + idx;
            const t = frameIndex / FPS;
            const w = workers[idx];
            await w.page.evaluate((sec) => window.setTime(sec), t);
            return await w.page.screenshot({
              type: 'png',
              clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT },
            });
          })
        );

        // Pipe PNG frames strictly in sequential frame order into FFmpeg
        for (const buf of pngBuffers) {
          if (ffmpegError) throw ffmpegError;
          const canContinue = ffmpeg.stdin.write(buf);
          if (!canContinue) {
            await once(ffmpeg.stdin, 'drain');
          }
        }

        const doneCount = batchStart + batchSize - startFrame;
        if (doneCount % 60 === 0 || doneCount === totalToRender || doneCount <= workerCount) {
          const elapsedSec = Math.max(0.001, (Date.now() - tStart) / 1000);
          const fpsRate = doneCount / elapsedSec;
          const etaSec = Math.round((totalToRender - doneCount) / Math.max(0.01, fpsRate));
          console.log(
            `  Rendered ${doneCount}/${totalToRender} frames (t=${((batchStart + batchSize) / FPS).toFixed(2)}s | ${fpsRate.toFixed(2)} fps | ETA ${etaSec}s)`
          );
        }
      }

      ffmpeg.stdin.end();
      const [exitCode] = await once(ffmpeg, 'close');
      if (exitCode !== 0) {
        throw new Error(`FFmpeg exited with code ${exitCode}:\n${getStderr()}`);
      }

      const totalSec = ((Date.now() - tStart) / 1000).toFixed(1);
      console.log(`Successfully rendered ${opts.out} in ${totalSec}s.`);
    } finally {
      await browser.close().catch(() => {});
    }
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error('Render failed:', err);
  process.exit(1);
});
