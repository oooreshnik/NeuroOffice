import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, Pause, Play, SkipBack } from 'lucide-react';
import {
  applyMasteringParams,
  buildMasteringGraph,
  createRoomImpulseBuffer,
  exportTrackAudio,
  formatTimecode,
  type MasteringGraph,
  sanitizeFilename,
  triggerBlobDownload,
} from '../lib/audio';
import type { ActiveTrack, ExportBitrate, MasteringParams } from '../types';

interface WaveformDeckProps {
  track: ActiveTrack | null;
  mastering: MasteringParams;
  bitrate: ExportBitrate;
  onChangeBitrate: (bitrate: ExportBitrate) => void;
  autoPlaySignal: number;
  suspended?: boolean;
}

export const WaveformDeck: React.FC<WaveformDeckProps> = ({
  track,
  mastering,
  bitrate,
  onChangeBitrate,
  autoPlaySignal,
  suspended = false,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bypass, setBypass] = useState(false);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [meterLevel, setMeterLevel] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Audio engine refs
  const ctxRef = useRef<AudioContext | null>(null);
  const graphRef = useRef<MasteringGraph | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const offsetRef = useRef(0); // source position in seconds
  const startedAtRef = useRef(0); // ctx.currentTime when source started
  const masteringRef = useRef(mastering);
  const bypassRef = useRef(bypass);
  const trackIdRef = useRef<string | null>(null);
  const isPlayingRef = useRef(false);

  const suspendedRef = useRef(suspended);
  suspendedRef.current = suspended;

  masteringRef.current = mastering;
  bypassRef.current = bypass;
  isPlayingRef.current = isPlaying;

  const ensureAudioEngine = useCallback(() => {
    if (!ctxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const impulse = createRoomImpulseBuffer(ctx);
      const graph = buildMasteringGraph(ctx, impulse);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;

      graph.output.connect(analyser);
      analyser.connect(ctx.destination);

      applyMasteringParams(graph, masteringRef.current, bypassRef.current, ctx.currentTime, true);

      ctxRef.current = ctx;
      graphRef.current = graph;
      analyserRef.current = analyser;
    }
    return ctxRef.current;
  }, []);

  const getRateFactor = useCallback(() => {
    if (bypassRef.current) return 1;
    const speed = Math.max(0.65, Math.min(1.65, masteringRef.current.speed));
    const detune = masteringRef.current.pitch * 100;
    return speed * Math.pow(2, detune / 1200);
  }, []);

  const computeLiveOffset = useCallback(() => {
    const ctx = ctxRef.current;
    const buf = audioBufferRef.current;
    if (!buf) return 0;
    if (!isPlayingRef.current || !ctx) return Math.min(buf.duration, offsetRef.current);
    const elapsed = Math.max(0, ctx.currentTime - startedAtRef.current);
    return Math.min(buf.duration, offsetRef.current + elapsed * getRateFactor());
  }, [getRateFactor]);

  const stopSourceOnly = useCallback(() => {
    if (sourceRef.current) {
      const src = sourceRef.current;
      src.onended = null;
      try {
        src.stop();
      } catch {
        // Ignore if already stopped
      }
      src.disconnect();
      sourceRef.current = null;
    }
  }, []);

  const pausePlayback = useCallback(() => {
    const pos = computeLiveOffset();
    offsetRef.current = pos;
    setCurrentTime(pos);
    stopSourceOnly();
    setIsPlaying(false);
    isPlayingRef.current = false;
    setMeterLevel(0);
  }, [computeLiveOffset, stopSourceOnly]);

  const startPlayback = useCallback(
    async (startOffset?: number) => {
      const buf = audioBufferRef.current;
      if (!buf) return;
      const ctx = ensureAudioEngine();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      stopSourceOnly();

      let pos = startOffset !== undefined ? startOffset : offsetRef.current;
      if (pos >= buf.duration - 0.02) pos = 0;
      offsetRef.current = pos;

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const speed = bypassRef.current ? 1 : masteringRef.current.speed;
      const detune = bypassRef.current ? 0 : masteringRef.current.pitch * 100;
      src.playbackRate.setValueAtTime(speed, ctx.currentTime);
      src.detune.setValueAtTime(detune, ctx.currentTime);

      if (graphRef.current) {
        src.connect(graphRef.current.input);
      }

      startedAtRef.current = ctx.currentTime;
      src.onended = () => {
        if (sourceRef.current === src) {
          sourceRef.current = null;
          offsetRef.current = 0;
          setCurrentTime(0);
          setIsPlaying(false);
          isPlayingRef.current = false;
          setMeterLevel(0);
        }
      };

      sourceRef.current = src;
      src.start(0, pos);
      setIsPlaying(true);
      isPlayingRef.current = true;
    },
    [ensureAudioEngine, stopSourceOnly],
  );

  // Close export menu on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    if (exportOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [exportOpen]);

  useEffect(() => {
    if (suspended && isPlayingRef.current) pausePlayback();
  }, [suspended, pausePlayback]);

  // Decode newly loaded track
  useEffect(() => {
    if (!track) {
      stopSourceOnly();
      audioBufferRef.current = null;
      trackIdRef.current = null;
      setDuration(0);
      setCurrentTime(0);
      setIsPlaying(false);
      return;
    }

    if (trackIdRef.current === track.id) return;
    trackIdRef.current = track.id;

    let cancelled = false;
    stopSourceOnly();
    offsetRef.current = 0;
    setCurrentTime(0);
    setDuration(track.durationSec);
    setIsPlaying(false);

    (async () => {
      try {
        const ctx = ensureAudioEngine();
        const ab = await track.wavBlob.arrayBuffer();
        const decoded = await ctx.decodeAudioData(ab.slice(0));
        if (cancelled) return;
        audioBufferRef.current = decoded;
        setDuration(decoded.duration);
        offsetRef.current = 0;
        if (autoPlaySignal > 0 && !suspendedRef.current) {
          await startPlayback(0);
        }
      } catch {
        // Ignore decode errors
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [track, autoPlaySignal, ensureAudioEngine, startPlayback, stopSourceOnly]);

  // Real-time mastering updates while playing
  useEffect(() => {
    const ctx = ctxRef.current;
    const graph = graphRef.current;
    if (!ctx || !graph) return;

    applyMasteringParams(graph, mastering, bypass, ctx.currentTime, false);

    if (sourceRef.current && isPlayingRef.current) {
      const currentPos = computeLiveOffset();
      offsetRef.current = currentPos;
      startedAtRef.current = ctx.currentTime;

      const speed = bypass ? 1 : mastering.speed;
      const detune = bypass ? 0 : mastering.pitch * 100;
      sourceRef.current.playbackRate.setTargetAtTime(speed, ctx.currentTime, 0.02);
      sourceRef.current.detune.setTargetAtTime(detune, ctx.currentTime, 0.02);
    }
  }, [mastering, bypass, computeLiveOffset]);

  // Animation loop: playhead, peak meter, waveform canvas
  useEffect(() => {
    const freqData = new Uint8Array(128);
    const timeData = new Uint8Array(128);

    const draw = () => {
      const canvas = canvasRef.current;
      const buf = audioBufferRef.current;
      const analyser = analyserRef.current;

      let pos = offsetRef.current;
      let peak = 0;

      if (isPlayingRef.current && buf && ctxRef.current) {
        pos = computeLiveOffset();
        setCurrentTime(pos);

        if (analyser) {
          analyser.getByteFrequencyData(freqData);
          analyser.getByteTimeDomainData(timeData);
          let maxDev = 0;
          for (let i = 0; i < timeData.length; i++) {
            const dev = Math.abs(timeData[i] - 128) / 128;
            if (dev > maxDev) maxDev = dev;
          }
          peak = Math.min(1, maxDev * 1.4);
          setMeterLevel(peak);
        }
      }

      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(100, Math.floor(rect.width * dpr));
        const h = Math.max(24, Math.floor(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ctx2d = canvas.getContext('2d');
        if (ctx2d) {
          ctx2d.clearRect(0, 0, w, h);

          const peaks = track?.peaks ?? [];
          const count = 136;
          const totalDur = buf?.duration || duration || 1;
          const progress = Math.max(0, Math.min(1, pos / totalDur));
          const step = w / count;
          const barW = Math.max(1 * dpr, step * 0.56);
          const midY = h / 2;

          for (let i = 0; i < count; i++) {
            const ratio = i / count;
            const rawAmp = peaks.length ? peaks[Math.min(peaks.length - 1, Math.floor((i / count) * peaks.length))] : 0.14;
            let boost = 0;
            if (isPlayingRef.current && analyser) {
              const bin = Math.min(freqData.length - 1, Math.floor((i / count) * 48));
              boost = (freqData[bin] / 255) * 0.12;
            }
            const amp = peaks.length ? Math.min(1, rawAmp + (ratio <= progress ? boost : 0)) : 0.12;
            const barH = Math.max(2 * dpr, amp * (h - 6 * dpr));
            const x = i * step + (step - barW) / 2;
            const y = midY - barH / 2;

            if (!peaks.length) {
              ctx2d.fillStyle = 'rgba(255,255,255,0.12)';
            } else if (ratio <= progress) {
              ctx2d.fillStyle = '#FFFFFF';
            } else if (hoverRatio !== null && ratio <= hoverRatio) {
              ctx2d.fillStyle = 'rgba(255,255,255,0.5)';
            } else {
              ctx2d.fillStyle = 'rgba(255,255,255,0.22)';
            }

            ctx2d.fillRect(x, y, barW, barH);
          }

          if (peaks.length) {
            const headX = Math.max(1, Math.min(w - 1, progress * w));
            ctx2d.fillStyle = '#FFFFFF';
            ctx2d.fillRect(headX - 0.75 * dpr, 0, 1.5 * dpr, h);
          }
        }
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [track, duration, hoverRatio, computeLiveOffset]);

  // Cleanup AudioContext on unmount
  useEffect(() => {
    return () => {
      stopSourceOnly();
      if (ctxRef.current) {
        void ctxRef.current.close().catch(() => undefined);
        ctxRef.current = null;
      }
    };
  }, [stopSourceOnly]);

  const handleTogglePlay = () => {
    if (!track || !audioBufferRef.current) return;
    if (isPlaying) {
      pausePlayback();
    } else {
      void startPlayback();
    }
  };

  const handleRestart = () => {
    if (!track || !audioBufferRef.current) return;
    offsetRef.current = 0;
    setCurrentTime(0);
    if (isPlaying) {
      void startPlayback(0);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!track || !audioBufferRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetSec = ratio * audioBufferRef.current.duration;
    offsetRef.current = targetSec;
    setCurrentTime(targetSec);
    if (isPlaying) {
      void startPlayback(targetSec);
    }
  };

  const handleExport = async (format: 'mp3' | 'wav', mastered: boolean) => {
    if (!track || isExporting) return;
    setIsExporting(true);
    setExportOpen(false);
    try {
      const blob = await exportTrackAudio(track.wavBlob, mastering, {
        format,
        mastered,
        bitrate,
      });
      const suffix = mastered ? 'master' : 'orig';
      const ext = format === 'mp3' ? 'mp3' : 'wav';
      triggerBlobDownload(blob, `${sanitizeFilename(track.title)}-${suffix}.${ext}`);
    } finally {
      setIsExporting(false);
    }
  };

  const disabled = !track;

  return (
    <footer className="shrink-0 border-t border-white/12 bg-[#0A0A0A] px-4 py-2.5 md:px-6">
      <div className="flex flex-wrap items-center gap-3 md:flex-nowrap md:gap-4">
        {/* Transport + meta */}
        <div className="flex min-w-0 items-center gap-2.5 md:w-[270px] md:shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            disabled={disabled}
            aria-label={isPlaying ? 'Пауза' : 'Воспроизвести'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-white text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
          >
            {isPlaying ? <Pause className="h-4 w-4 fill-black" /> : <Play className="ml-0.5 h-4 w-4 fill-black" />}
          </button>

          <button
            type="button"
            onClick={handleRestart}
            disabled={disabled}
            aria-label="В начало"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-white/15 text-[#D4D4D8] transition-colors hover:border-white/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium text-white">
              {track ? track.title : 'Нет активной записи'}
            </div>
            <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-[#A1A1AA] tabular-nums">
              <span>
                {formatTimecode(currentTime)} / {formatTimecode(duration)}
              </span>
              <span className="inline-flex h-1.5 w-10 overflow-hidden bg-white/10" aria-hidden="true">
                <span
                  className="h-full bg-white transition-[width] duration-75"
                  style={{ width: `${Math.round(meterLevel * 100)}%` }}
                />
              </span>
            </div>
          </div>
        </div>

        {/* Waveform canvas */}
        <div className="order-3 w-full md:order-2 md:min-w-0 md:flex-1">
          <canvas
            ref={canvasRef}
            onClick={handleSeek}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setHoverRatio(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)));
            }}
            onMouseLeave={() => setHoverRatio(null)}
            className={`h-10 w-full ${disabled ? 'cursor-default' : 'cursor-pointer'}`}
            aria-label="Форма волны и перемотка"
          />
        </div>

        {/* A/B toggle + export */}
        <div className="order-2 ml-auto flex shrink-0 items-center gap-2 md:order-3 md:ml-0">
          <button
            type="button"
            onClick={() => setBypass((prev) => !prev)}
            disabled={disabled}
            className={`h-8 rounded-sm border px-2.5 font-mono text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-35 ${
              bypass
                ? 'border-white/25 bg-transparent text-[#D4D4D8] hover:border-white/50 hover:text-white'
                : 'border-white bg-white text-black'
            }`}
            title="Переключение между чистым оригиналом и обработкой"
          >
            {bypass ? 'A · Оригинал' : 'B · Мастеринг'}
          </button>

          <button
            type="button"
            onClick={() => void handleExport('mp3', !bypass)}
            disabled={disabled || isExporting}
            className="inline-flex h-8 items-center gap-1 rounded-sm border border-white/15 px-2.5 font-mono text-[11px] font-medium text-white transition-colors hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-35 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3 w-3" />
            <span>{isExporting ? '…' : 'MP3'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExport('wav', !bypass)}
            disabled={disabled || isExporting}
            className="inline-flex h-8 items-center gap-1 rounded-sm border border-white/15 px-2.5 font-mono text-[11px] font-medium text-white transition-colors hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-35 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3 w-3" />
            <span>WAV</span>
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setExportOpen((prev) => !prev)}
              disabled={disabled || isExporting}
              aria-label="Параметры экспорта"
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-white/15 text-[#D4D4D8] transition-colors hover:border-white/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {exportOpen && (
              <div className="absolute right-0 bottom-10 z-50 w-60 rounded-sm border border-white/20 bg-[#0C0C0C] p-3">
                <div className="text-[11px] font-medium text-[#A1A1AA]">Битрейт MP3</div>
                <div className="mt-1.5 grid grid-cols-3 gap-1">
                  {([128, 192, 320] as ExportBitrate[]).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => onChangeBitrate(b)}
                      className={`h-7 rounded-sm border font-mono text-[11px] tabular-nums transition-colors cursor-pointer ${
                        bitrate === b
                          ? 'border-white bg-white text-black'
                          : 'border-white/12 text-[#D4D4D8] hover:border-white/35 hover:text-white'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                <div className="mt-1 text-[10px] text-[#71717A] font-mono tabular-nums">
                  {bitrate} кбит/с
                </div>

                <div className="mt-3 space-y-1 border-t border-white/10 pt-2.5">
                  <button
                    type="button"
                    onClick={() => void handleExport('mp3', true)}
                    className="flex h-8 w-full items-center justify-between rounded-sm px-2 text-xs text-white transition-colors hover:bg-white/10 cursor-pointer"
                  >
                    <span>MP3 с мастерингом</span>
                    <span className="font-mono text-[10px] text-[#71717A]">{bitrate}k</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExport('mp3', false)}
                    className="flex h-8 w-full items-center justify-between rounded-sm px-2 text-xs text-[#D4D4D8] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <span>MP3 оригинал</span>
                    <span className="font-mono text-[10px] text-[#71717A]">{bitrate}k</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExport('wav', true)}
                    className="flex h-8 w-full items-center justify-between rounded-sm px-2 text-xs text-white transition-colors hover:bg-white/10 cursor-pointer"
                  >
                    <span>WAV с мастерингом</span>
                    <span className="font-mono text-[10px] text-[#71717A]">24 кГц</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExport('wav', false)}
                    className="flex h-8 w-full items-center justify-between rounded-sm px-2 text-xs text-[#D4D4D8] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <span>WAV оригинал</span>
                    <span className="font-mono text-[10px] text-[#71717A]">24 кГц</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
