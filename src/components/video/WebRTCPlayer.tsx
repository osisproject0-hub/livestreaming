"use client";

import { PlaceHolderImages } from '@/lib/placeholder-images';
import Image from 'next/image';

const videoPoster = PlaceHolderImages.find(p => p.id === 'video-poster');

export function WebRTCPlayer() {
  // In a real application, a `ref` would be attached to the video element
  // and used by a WebRTC hook to manage the stream.
  return (
    <div className="relative aspect-video w-full bg-black">
      {videoPoster && (
        <Image
          src={videoPoster.imageUrl}
          alt={videoPoster.description}
          layout="fill"
          objectFit="cover"
          priority
          data-ai-hint={videoPoster.imageHint}
        />
      )}
      <video
        className="absolute inset-0 h-full w-full"
        autoPlay
        playsInline
        muted
      />
    </div>
  );
}
