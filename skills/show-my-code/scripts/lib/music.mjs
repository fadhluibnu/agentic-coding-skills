// Show My Code: background music for the explainer.
//
// Bundled music tracks are intentionally omitted in this lightweight build.
// Videos default to silent; users may still pass their own local audio file.
//
//   resolveMusic('none' | '<audio file>')
//   await addMusic({ videoFile, music, duration, markers })   // muxes in place, video stream copied
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { FFMPEG, ffmpegSpawnOptions } from './ffmpeg.mjs';
import { withTempOutput } from './safe-write.mjs';

const run = promisify(execFile);

export const TRACKS = Object.freeze({});
export const DEFAULT_MUSIC = 'none';
const LICENSE = 'CC0 1.0 (public domain)';

const AUDIO_EXT = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac)$/i;
const OFF = new Set(['none', 'off', 'no', 'false', '0']);

/**
 * Turn a --music value into a track descriptor, or null for no music.
 * Accepts a bundled mood name or a path to a local audio file. URLs and ffmpeg
 * protocol strings (http:, concat:, pipe:, …) are rejected, because only local
 * files are ever read.
 */
export function resolveMusic(choice = DEFAULT_MUSIC, { cwd = process.cwd() } = {}) {
  if (choice === false || choice === null) return null;
  if (choice === undefined || choice === true || choice === '') choice = DEFAULT_MUSIC;
  const raw = String(choice).trim();
  const key = raw.toLowerCase();
  if (OFF.has(key)) return null;
  if (Object.prototype.hasOwnProperty.call(TRACKS, key)) {
    const t = TRACKS[key];
    return { id: key, ...t, license: LICENSE, bundled: true };
  }
  const moods = Object.keys(TRACKS);
  const allowed = moods.length ? `${moods.join(', ')}, none` : 'none';
  // "scheme:" prefixes would make ffmpeg open URLs or special protocols; allow Windows drive letters only.
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^[a-z]:[\\/]/i.test(raw)) {
    throw new Error(`--music must be ${allowed} or a local audio file path (got "${raw}")`);
  }
  if (!AUDIO_EXT.test(raw)) {
    throw new Error(`--music "${raw}" is not supported here (bundled music tracks are omitted; use none or a local audio file: .mp3 .m4a .aac .wav .ogg .opus .flac)`);
  }
  const abs = path.resolve(cwd, raw);
  let st;
  try { st = fs.statSync(abs); } catch { throw new Error(`music file not found: ${raw}`); }
  if (!st.isFile()) throw new Error(`music path is not a file: ${raw}`);
  if (st.size > 200 * 1024 * 1024) throw new Error(`music file is too large (>200 MB): ${raw}`);
  return { id: 'custom', file: abs, title: path.basename(abs).replace(AUDIO_EXT, ''), artist: null, license: null, drop: null, bundled: false };
}

/**
 * Plan where the track starts. A bundled track with a known beat drop is shifted
 * so the drop lands just as the map appears. Returns { offset, delay } in seconds:
 * offset skips into the track, and delay holds the track back from the video start.
 */
export function planSync(music, markers) {
  // +0.55s: the first map cards pop in ~0.5s after the map scene starts.
  const target = markers && Number.isFinite(markers.map) ? markers.map + 0.55 : null;
  if (!music || !Number.isFinite(music.drop) || target === null) return { offset: 0, delay: 0, synced: false };
  const d = music.drop - target;
  if (d >= 0) return { offset: Math.min(d, 8), delay: 0, synced: d <= 8 };
  return { offset: 0, delay: Math.min(-d, 3), synced: -d <= 3 };
}

/**
 * Mux a music track into an MP4 in place. The video stream is copied untouched and
 * the audio is AAC 192k / 48 kHz. Fades in and out; user tracks are loudness-normalized.
 */
export async function addMusic({ videoFile, music, duration, markers } = {}) {
  if (!music) return null;
  if (typeof videoFile !== 'string' || !/\.mp4$/i.test(videoFile)) throw new TypeError('videoFile must be an .mp4 path');
  if (!(duration > 0)) throw new TypeError('duration must be > 0');
  const st = fs.statSync(music.file);
  if (!st.isFile()) throw new Error('music file missing: ' + music.file);

  const { offset, delay, synced } = planSync(music, markers);
  const fadeIn = music.bundled ? 0.25 : 1.0;
  const fadeOut = Math.min(3, Math.max(1, duration * 0.06));
  const filters = [];
  if (delay > 0) {
    const ms = Math.round(delay * 1000);
    filters.push(`adelay=${ms}:all=1`);
  }
  if (!music.bundled) filters.push('loudnorm=I=-16:TP=-1.5:LRA=11');
  filters.push(`afade=t=in:st=${delay.toFixed(3)}:d=${fadeIn}`);
  filters.push(`afade=t=out:st=${Math.max(0, duration - fadeOut).toFixed(3)}:d=${fadeOut.toFixed(3)}`);
  filters.push('aresample=48000');

  // The video is replaced, never written through: refuse a symlink there, write the muxed file into a
  // private temp folder next to it, then rename it over the original.
  const out = path.resolve(videoFile);
  const vst = fs.lstatSync(out);
  if (vst.isSymbolicLink() || !vst.isFile()) throw new Error(`refusing to add music: ${out} is not a regular file`);
  try {
    await withTempOutput(out, (tmp) => run(FFMPEG, [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-protocol_whitelist', 'file', '-i', 'file:' + out,
      '-protocol_whitelist', 'file', '-ss', offset.toFixed(3), '-stream_loop', '-1', '-i', 'file:' + path.resolve(music.file),
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'copy',
      '-af', filters.join(','),
      '-c:a', 'aac', '-b:a', '192k', '-ac', '2',
      '-t', duration.toFixed(3),
      '-movflags', '+faststart',
      'file:' + path.resolve(tmp),
    ], ffmpegSpawnOptions({ maxBuffer: 1 << 24 })));
  } catch (e) {
    throw new Error('adding music failed: ' + String((e && e.stderr) || (e && e.message) || e).trim().split('\n').slice(-3).join(' '));
  }
  return { title: music.title, artist: music.artist, license: music.license, offset, delay, synced };
}

/** One-line credit, e.g. "Blue Skies · HoliznaCC0 · CC0". */
export function musicCredit(music) {
  if (!music) return null;
  const by = music.artist && music.artist !== 'FreePD' ? music.artist : (music.bundled ? 'FreePD.com' : null);
  return [music.title, by, music.bundled ? 'CC0' : null].filter(Boolean).join(' · ');
}
