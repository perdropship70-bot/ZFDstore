import { Camera, Check, RefreshCw, RotateCcw, SwitchCamera, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/LangContext';

interface CameraCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (dataUrl: string) => void;
}

/**
 * Direct in-page camera capture using getUserMedia + offscreen canvas.
 * Captured frames stay strictly in browser memory as compressed JPEG data URLs
 * and are NEVER saved to the phone gallery/storage.
 */
export function CameraCaptureModal({ open, onClose, onCapture }: CameraCaptureModalProps) {
  const { t } = useLang();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string>('');
  const [starting, setStarting] = useState<boolean>(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopStream();
      setError('');
      setStarting(true);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError(t.cam_error);
        setStarting(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch {
        // Fallback without facingMode constraint (useful on desktop webcams)
        try {
          const fallback = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          streamRef.current = fallback;
          if (videoRef.current) {
            videoRef.current.srcObject = fallback;
            await videoRef.current.play().catch(() => {});
          }
        } catch {
          setError(t.cam_error);
        }
      } finally {
        setStarting(false);
      }
    },
    [stopStream, t.cam_error]
  );

  useEffect(() => {
    if (open) {
      setPreview(null);
      startCamera(facing);
    } else {
      stopStream();
      setPreview(null);
      setError('');
    }
    return () => {
      stopStream();
    };
  }, [open, facing, startCamera, stopStream]);

  if (!open) return null;

  const takePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth) return;

    const maxW = 960;
    const scale = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
    const targetW = Math.round(video.videoWidth * scale);
    const targetH = Math.round(video.videoHeight * scale);

    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facing === 'user') {
      ctx.translate(targetW, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, targetW, targetH);

    // Compressed JPEG directly in memory (never touches device gallery)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    setPreview(dataUrl);
    stopStream();
  };

  const handleRetake = () => {
    setPreview(null);
    startCamera(facing);
  };

  const handleUsePhoto = () => {
    if (!preview) return;
    onCapture(preview);
    stopStream();
    onClose();
  };

  const handleSwitchCamera = () => {
    setPreview(null);
    setFacing((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-charcoal/85 p-3 backdrop-blur-sm sm:p-6">
      <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-charcoal text-cream shadow-2xl ring-1 ring-white/10">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-500 text-white">
              <Camera className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="font-display text-sm font-bold">{t.cam_title}</h3>
              <p className="text-[11px] text-cream/60">{t.cam_no_save_note}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-cream hover:bg-white/20"
            aria-label={t.close}
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Viewport */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
          {preview ? (
            <img src={preview} alt="Captured" className="h-full w-full object-contain" />
          ) : error ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <Camera className="h-10 w-10 text-primary-400" />
              <p className="max-w-xs text-xs leading-relaxed text-cream/80">{error}</p>
              <button
                type="button"
                onClick={() => startCamera(facing)}
                className="flex items-center gap-1.5 rounded-full bg-primary-500 px-4 py-2 text-xs font-bold text-white hover:bg-primary-600"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t.cam_retake}
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={`h-full w-full object-cover ${facing === 'user' ? 'scale-x-[-1]' : ''}`}
              />
              {starting && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-semibold text-cream/80">
                  {t.loading}
                </div>
              )}
              {/* Viewfinder guides */}
              <div className="pointer-events-none absolute inset-6 rounded-2xl border border-dashed border-white/35" />
            </>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          {preview ? (
            <>
              <button
                type="button"
                onClick={handleRetake}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white/10 py-3 text-xs font-bold text-cream hover:bg-white/20"
              >
                <RotateCcw className="h-4 w-4" />
                {t.cam_retake}
              </button>
              <button
                type="button"
                onClick={handleUsePhoto}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary-500 py-3 text-xs font-bold text-white hover:bg-primary-600"
              >
                <Check className="h-4 w-4" />
                {t.cam_use}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleSwitchCamera}
                className="flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-3 text-xs font-bold text-cream hover:bg-white/20"
              >
                <SwitchCamera className="h-4 w-4" />
                <span className="hidden sm:inline">{t.cam_switch}</span>
              </button>
              <button
                type="button"
                onClick={takePhoto}
                disabled={Boolean(error) || starting}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary-500 py-3 text-sm font-bold text-white shadow-card transition-all hover:bg-primary-600 disabled:opacity-40"
              >
                <Camera className="h-4.5 w-4.5" />
                {t.cam_take}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
