"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ScanBarcode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Detector = {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
};
type DetectorCtor = new (opts: { formats: string[] }) => Detector;

/**
 * Scans with the camera where the browser supports the BarcodeDetector API (Chrome on Android, Edge),
 * and always offers typing the number as a fallback.
 */
export function BarcodeScanner({ day, meal }: { day: string; meal: string }) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const [scanning, setScanning] = useState(false);
  const supported = useSyncExternalStore(
    () => () => {},
    () => "BarcodeDetector" in window,
    () => false,
  );
  const [error, setError] = useState<string | null>(null);

  const go = (code: string) =>
    router.push(
      `/food/add?day=${day}&meal=${meal}&barcode=${encodeURIComponent(code)}`,
    );

  useEffect(() => {
    if (!scanning) return;
    let stream: MediaStream | null = null;
    let stopped = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        const Ctor = (window as unknown as { BarcodeDetector: DetectorCtor })
          .BarcodeDetector;
        const detector = new Ctor({
          formats: ["ean_13", "ean_8", "upc_a", "upc_e"],
        });
        while (!stopped) {
          const codes = await detector.detect(video.current);
          if (codes[0]?.rawValue) {
            stopped = true;
            go(codes[0].rawValue);
            break;
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      } catch {
        setError("Couldn't open the camera. Type the barcode instead.");
        setScanning(false);
      }
    })();
    return () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  return (
    <div className="space-y-3">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const code = new FormData(e.currentTarget).get("barcode");
          if (code) go(String(code).trim());
        }}
      >
        <Input
          name="barcode"
          inputMode="numeric"
          placeholder="Barcode number"
          className="max-w-48"
        />
        <Button type="submit" variant="outline">
          Look up
        </Button>
        {supported && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setScanning((s) => !s)}
          >
            <ScanBarcode className="size-4" /> {scanning ? "Stop" : "Scan"}
          </Button>
        )}
      </form>
      {scanning && (
        <video
          ref={video}
          className="w-full max-w-sm rounded-md bg-black"
          muted
          playsInline
        />
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
