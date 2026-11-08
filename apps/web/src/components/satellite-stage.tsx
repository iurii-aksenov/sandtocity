"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useChromeInset } from "@/lib/chrome";
import { useI18n } from "./language";

type Pin = {
  lng: number;
  lat: number;
  label: string;
  bbox: number[];
  imgSrc: string;
};

type Props = {
  resetKey: string;
  pin: Pin | null;
  children: ReactNode;
};

const MIN = 1;
const MAX = 6;

function clamp(n: number, a: number, b: number) {
  return Math.min(b, Math.max(a, n));
}

/** Wheel, pinch and +/- on the satellite frame. Drag pans once zoomed in. */
export default function SatelliteStage({ resetKey, pin, children }: Props) {
  const { t } = useI18n();
  const inset = useChromeInset();
  const frame = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [seenReset, setSeenReset] = useState(resetKey);
  if (seenReset !== resetKey) {
    setSeenReset(resetKey);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }
  const pinKey = pin ? `${pin.lng},${pin.lat},${pin.imgSrc},${pin.bbox.join(",")}` : "";
  const [pinDraw, setPinDraw] = useState<{ key: string; px: { x: number; y: number } | null }>({
    key: "",
    px: null,
  });
  if (pinDraw.key !== pinKey) setPinDraw({ key: pinKey, px: null });
  const pinPx = pinDraw.key === pinKey ? pinDraw.px : null;
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);
  const drag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const applyZoom = (next: number) => {
    const z = clamp(next, MIN, MAX);
    zoomRef.current = z;
    setZoom(z);
    if (z === 1) {
      panRef.current = { x: 0, y: 0 };
      setPan({ x: 0, y: 0 });
    }
  };

  useLayoutEffect(() => {
    zoomRef.current = zoom;
    panRef.current = pan;
  }, [zoom, pan]);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      applyZoom(zoomRef.current * factor);
    };
    const pinchDist = (touches: TouchList) => {
      const a = touches[0];
      const b = touches[1];
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        pinch.current = { dist: pinchDist(e.touches), zoom: zoomRef.current };
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinch.current && pinch.current.dist > 0) {
        e.preventDefault();
        applyZoom(pinch.current.zoom * (pinchDist(e.touches) / pinch.current.dist));
      }
    };
    const onTouchEnd = () => {
      pinch.current = null;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: false });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  useEffect(() => {
    if (!pin) return;
    const el = frame.current;
    if (!el) return;
    let cancel = false;
    const place = (imgW: number, imgH: number) => {
      if (cancel || !frame.current) return;
      const boxW = frame.current.clientWidth;
      const boxH = frame.current.clientHeight;
      const [x0, y0, x1, y1] = pin.bbox;
      const nx = (pin.lng - x0) / (x1 - x0);
      const ny = (y1 - pin.lat) / (y1 - y0);
      const scale = Math.min(boxW / imgW, boxH / imgH);
      const dw = imgW * scale;
      const dh = imgH * scale;
      const x = (boxW - dw) / 2 + nx * dw;
      const y = (boxH - dh) / 2 + ny * dh;
      setPinDraw({ key: pinKey, px: { x, y } });
    };
    const img = new Image();
    img.onload = () => place(img.naturalWidth, img.naturalHeight);
    img.src = pin.imgSrc;
    const ro = new ResizeObserver(() => {
      if (img.naturalWidth) place(img.naturalWidth, img.naturalHeight);
    });
    ro.observe(el);
    return () => {
      cancel = true;
      ro.disconnect();
    };
  }, [pin, pinKey]);

  return (
    <div
      ref={frame}
      className="absolute inset-x-0 touch-none overflow-hidden"
      style={{ top: inset.top, bottom: inset.bottom }}
      onPointerDown={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest("button, a, input")) return;
        if (zoomRef.current <= 1) return;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.current.size === 2) {
          const [a, b] = [...pointers.current.values()];
          pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: zoomRef.current };
          drag.current = null;
          return;
        }
        if (zoomRef.current > 1) {
          drag.current = { x: e.clientX, y: e.clientY, panX: panRef.current.x, panY: panRef.current.y };
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      }}
      onPointerMove={(e) => {
        if (!pointers.current.has(e.pointerId)) return;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.current.size >= 2 && pinch.current) {
          const [a, b] = [...pointers.current.values()];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          applyZoom(pinch.current.zoom * (dist / pinch.current.dist));
          return;
        }
        if (drag.current && zoomRef.current > 1) {
          const x = drag.current.panX + (e.clientX - drag.current.x);
          const y = drag.current.panY + (e.clientY - drag.current.y);
          panRef.current = { x, y };
          setPan({ x, y });
        }
      }}
      onPointerUp={(e) => {
        pointers.current.delete(e.pointerId);
        if (pointers.current.size < 2) pinch.current = null;
        drag.current = null;
      }}
      onPointerCancel={(e) => {
        pointers.current.delete(e.pointerId);
        pinch.current = null;
        drag.current = null;
      }}
    >
      <div
        className="relative h-full w-full"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: "center center",
        }}
      >
        {children}
        {pin && pinPx && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
            style={{ left: pinPx.x, top: pinPx.y }}
          >
            <div className="mb-1 max-w-[12rem] truncate rounded-full bg-ink/85 px-2 py-0.5 text-[10px] text-sand">
              {pin.label}
            </div>
            <div className="mx-auto size-3 rounded-full border-2 border-white bg-gulf shadow" />
          </div>
        )}
      </div>

      <div className="absolute end-3 top-1/2 z-30 flex -translate-y-1/2 flex-col gap-1">
        <button
          type="button"
          aria-label={t.zoomIn}
          className="grid size-9 place-items-center rounded-full border border-white/20 bg-ink/75 text-lg text-white backdrop-blur-md hover:bg-ink"
          onClick={() => applyZoom(zoomRef.current * 1.35)}
        >
          +
        </button>
        <button
          type="button"
          aria-label={t.zoomOut}
          className="grid size-9 place-items-center rounded-full border border-white/20 bg-ink/75 text-lg text-white backdrop-blur-md hover:bg-ink"
          onClick={() => applyZoom(zoomRef.current / 1.35)}
        >
          −
        </button>
        {zoom > 1 && (
          <button
            type="button"
            aria-label={t.zoomReset}
            className="grid size-9 place-items-center rounded-full border border-white/20 bg-ink/75 text-[10px] text-sand backdrop-blur-md hover:bg-ink"
            onClick={() => applyZoom(1)}
          >
            1×
          </button>
        )}
      </div>
    </div>
  );
}
