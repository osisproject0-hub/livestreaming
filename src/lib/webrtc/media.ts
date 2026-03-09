// This file will contain helper functions for handling media streams.

export type Resolution = '720p' | '1080p';

const videoConstraints: Record<Resolution, MediaTrackConstraints> = {
  '720p': {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30 },
  },
  '1080p': {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 60 },
  },
};

/**
 * Gets user media (camera and microphone) with specified constraints.
 * @param {Resolution} resolution - The desired video resolution.
 * @returns {Promise<MediaStream>} A promise that resolves with the MediaStream.
 */
export async function getUserMedia(resolution: Resolution): Promise<MediaStream> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('getUserMedia is not supported in this browser.');
  }

  const constraints: MediaStreamConstraints = {
    video: videoConstraints[resolution],
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  };

  console.log('Requesting user media with constraints:', constraints);
  return navigator.mediaDevices.getUserMedia(constraints);
}
