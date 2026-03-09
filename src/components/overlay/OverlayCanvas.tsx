"use client";

import { useAppStore } from '@/store/appStore';
import React, { useRef, useEffect, useState } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Overlay } from '@/data/types';


const FONT_CACHE = new Map<string, FontFace>();

async function loadFont(fontFamily: string, weight: string | number = 400): Promise<void> {
  const fontKey = `${fontFamily}-${weight}`;
  if (FONT_CACHE.has(fontKey)) {
    return;
  }
  
  try {
    const font = new FontFace(fontFamily, `url(https://fonts.gstatic.com/s/inter/v13/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa1ZL7.woff2)`);
    await font.load();
    document.fonts.add(font);
    FONT_CACHE.set(fontKey, font);
  } catch (e) {
    console.error(`Gagal memuat font: ${fontFamily}`, e);
  }
}

export function OverlayCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { activeSceneId, selectedOverlayId, setSelectedOverlayId, activeStreamId } = useAppStore();
  const { user } = useUser();
  const db = useFirestore();

  const [images, setImages] = useState<Map<string, HTMLImageElement>>(new Map());
  const [tickerOffsets, setTickerOffsets] = useState<Map<string, number>>(new Map());

  const overlaysQuery = useMemoFirebase(() => 
      user && activeStreamId && activeSceneId 
          ? query(
              collection(db, 'users', user.uid, 'streams', activeStreamId, 'overlays'),
              where('sceneId', '==', activeSceneId)
            ) 
          : null, 
  [db, user, activeStreamId, activeSceneId]);

  const { data: overlays } = useCollection<Overlay>(overlaysQuery);

  useEffect(() => {
    const imageOverlays = overlays?.filter(o => o.type === 'image' || o.type === 'logo') || [];
    imageOverlays.forEach(overlay => {
      if (!images.has(overlay.content) && overlay.content) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = overlay.content;
        img.onload = () => {
          setImages(prevImages => new Map(prevImages).set(overlay.content, img));
        };
      }
    });
  }, [overlays, images]);

  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    
    const render = async () => {
      context.clearRect(0, 0, canvas.width, canvas.height);

      const visibleOverlays = overlays?.filter(o => o.visible) || [];

      for (const overlay of visibleOverlays) {
        context.save();
        context.globalAlpha = overlay.opacity;
        
        const centerX = overlay.x + overlay.width / 2;
        const centerY = overlay.y + overlay.height / 2;
        context.translate(centerX, centerY);
        context.rotate(overlay.rotation * Math.PI / 180);
        context.translate(-centerX, -centerY);

        switch (overlay.type) {
          case 'logo':
          case 'image':
            const img = images.get(overlay.content);
            if (img) {
              context.drawImage(img, overlay.x, overlay.y, overlay.width, overlay.height);
            }
            break;
          case 'text':
            if (overlay.fontFamily) await loadFont(overlay.fontFamily);
            context.font = `${overlay.fontSize || 24}px ${overlay.fontFamily || 'sans-serif'}`;
            context.fillStyle = overlay.color || '#FFFFFF';
            context.fillText(overlay.content, overlay.x, overlay.y + (overlay.fontSize || 24));
            break;
          case 'ticker':
            const offset = tickerOffsets.get(overlay.id) || 0;
            if (overlay.fontFamily) await loadFont(overlay.fontFamily);
            context.font = `${overlay.fontSize || 24}px ${overlay.fontFamily || 'sans-serif'}`;
            context.fillStyle = overlay.color || '#FFFFFF';
            context.save();
            context.rect(overlay.x, overlay.y, overlay.width, overlay.height);
            context.clip();
            const textWidth = context.measureText(overlay.content).width;
            context.fillText(overlay.content, overlay.x + offset, overlay.y + (overlay.fontSize || 24));
            context.restore();

            setTickerOffsets(prev => {
              const newOffsets = new Map(prev);
              let newOffset = offset - 0.5;
              if (newOffset < -textWidth) {
                newOffset = overlay.width;
              }
              newOffsets.set(overlay.id, newOffset);
              return newOffsets;
            });

            break;
        }
        
        if (overlay.id === selectedOverlayId) {
            context.strokeStyle = 'hsl(var(--primary))';
            context.lineWidth = 2;
            context.strokeRect(overlay.x - 1, overlay.y - 1, overlay.width + 2, overlay.height + 2);
        }

        context.restore();
      }
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [overlays, images, tickerOffsets, selectedOverlayId]);

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !overlays) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);

    const clickedOverlay = [...overlays].reverse().find(o => 
      o.visible && x >= o.x && x <= o.x + o.width && y >= o.y && y <= o.y + o.height
    );

    setSelectedOverlayId(clickedOverlay ? clickedOverlay.id : null);
  };

  return (
    <canvas
      ref={canvasRef}
      width={1920}
      height={1080}
      className="absolute inset-0 h-full w-full"
      onClick={handleCanvasClick}
    />
  );
}
