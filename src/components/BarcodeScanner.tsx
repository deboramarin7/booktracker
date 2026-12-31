import { useEffect, useRef, useState } from "react";
import { Loader2, ScanBarcode, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/** ¿Es un ISBN válido de libro? (EAN-13 que empieza por 978/979, con su dígito de control). */
export function isValidIsbn13(code: string) {
  if (!/^97[89]\d{10}$/.test(code)) return false;
  const sum = code.slice(0, 12).split("").reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(code[12]);
}

/** Lector del navegador (Chrome en Android y otros); en iPhone no existe y se usa ZXing. */
type NativeDetector = { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
const nativeDetector = (): NativeDetector | null => {
  const BD = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => NativeDetector }).BarcodeDetector;
  try { return BD ? new BD({ formats: ["ean_13"] }) : null; } catch { return null; }
};

/** El navegador puede usar la cámara (hace falta https y un navegador moderno). */
export const canScan = () => typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

/**
 * Ventana con la cámara para leer el código de barras de la contraportada.
 * Cuando encuentra un ISBN válido llama a onDetected y se cierra.
 */
export function BarcodeScanner({ open, onOpenChange, onDetected }: { open: boolean; onOpenChange: (v: boolean) => void; onDetected: (isbn: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<"starting" | "scanning" | "denied" | "error">("starting");

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    let stopped = false;
    let zxingControls: { stop: () => void } | null = null;
    let timer: number | undefined;
    setStatus("starting");

    const found = (raw: string) => {
      const code = raw.replace(/\D/g, "");
      if (stopped || !isValidIsbn13(code)) return false;
      stopped = true;
      navigator.vibrate?.(60);
      onDetected(code);
      onOpenChange(false);
      return true;
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        const video = videoRef.current;
        if (!video || stopped) return;
        video.srcObject = stream;
        await video.play().catch(() => undefined);
        setStatus("scanning");

        const native = nativeDetector();
        if (native) {
          const tick = async () => {
            if (stopped) return;
            try {
              const codes = await native.detect(video);
              if (codes.some((c) => found(c.rawValue))) return;
            } catch { /* fotograma sin código */ }
            timer = window.setTimeout(tick, 200);
          };
          tick();
        } else {
          const { BrowserMultiFormatReader } = await import("@zxing/browser");
          const { DecodeHintType, BarcodeFormat } = await import("@zxing/library");
          const hints = new Map();
          hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13]);
          hints.set(DecodeHintType.TRY_HARDER, true);
          const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 150 });
          if (stopped) return;
          zxingControls = await reader.decodeFromVideoElement(video, (result) => {
            if (result) found(result.getText());
          });
        }
      } catch (e) {
        const name = (e as { name?: string })?.name;
        setStatus(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "error");
      }
    })();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      zxingControls?.stop();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm gap-3 p-4">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-base"><ScanBarcode className="h-4 w-4 text-primary" /> Escanear código de barras</DialogTitle>
        </DialogHeader>
        <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-black">
          <video ref={videoRef} className="h-full w-full object-cover" playsInline muted autoPlay />
          {status === "scanning" && (
            <>
              {/* marco para encuadrar el código */}
              <div className="pointer-events-none absolute inset-x-[12%] top-1/2 h-[22%] -translate-y-1/2 rounded-lg border-2 border-primary shadow-[0_0_0_2000px_rgba(0,0,0,0.45)]" />
              <div className="pointer-events-none absolute inset-x-[14%] top-1/2 h-0.5 -translate-y-1/2 animate-pulse bg-red-500/80" />
            </>
          )}
          {status === "starting" && <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-white/80" /></div>}
          {(status === "denied" || status === "error") && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-sm text-white/85">
              <X className="h-6 w-6 text-red-400" />
              {status === "denied"
                ? "No hay permiso para usar la cámara. Actívalo en los ajustes del navegador para esta web y vuelve a intentarlo."
                : "No se ha podido abrir la cámara. Puedes escribir el ISBN en el buscador."}
            </div>
          )}
        </div>
        <p className="text-center text-xs text-muted-foreground">Apunta al código de barras de la contraportada (el ISBN que empieza por 978 o 979).</p>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
      </DialogContent>
    </Dialog>
  );
}
