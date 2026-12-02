import { useEffect, useState } from 'react';
import { seededRandom } from './daily';
import { edgePoint } from './whos-that';

const SIZE = 64;

/**
 * Reads the artwork's transparency to zoom on its outline, or uses `fallback` if it can't.
 * `ready` turns true once that is settled, so the image only shows in its final position.
 */
export function useSilhouetteOrigin(url: string, seed: string, fallback: { x: number; y: number }) {
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setOrigin(null);
    setReady(false);
    let cancelled = false;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = SIZE;
        canvas.height = SIZE;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('No canvas');
        context.drawImage(image, 0, 0, SIZE, SIZE);
        const pixels = context.getImageData(0, 0, SIZE, SIZE).data;
        const alpha = new Uint8Array(SIZE * SIZE);
        for (let i = 0; i < alpha.length; i++) alpha[i] = pixels[i * 4 + 3];
        setOrigin(edgePoint(alpha, SIZE, seededRandom(`edge:${seed}`)));
      } catch {
        // A canvas tainted by a server without CORS: keep the fallback.
      }
      setReady(true);
    };
    image.onerror = () => !cancelled && setReady(true);
    image.src = url;
    return () => {
      cancelled = true;
    };
  }, [url, seed]);

  return { origin: origin ?? fallback, ready };
}
