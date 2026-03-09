// This file will contain high-level logic for a WebRTC peer.

/**
 * Creates an offer for a new WebRTC session.
 * @param {RTCPeerConnection} pc - The peer connection instance.
 * @returns {Promise<RTCSessionDescriptionInit>} A promise that resolves with the offer.
 */
export async function createOffer(pc: RTCPeerConnection): Promise<RTCSessionDescriptionInit> {
  const offer = await pc.createOffer({
    offerToReceiveAudio: true,
    offerToReceiveVideo: true,
  });
  await pc.setLocalDescription(offer);
  console.log('Created and set local offer.');
  return offer;
}

/**
 * Creates an answer to a received offer.
 * @param {RTCPeerConnection} pc - The peer connection instance.
 * @param {RTCSessionDescriptionInit} offer - The received offer.
 * @returns {Promise<RTCSessionDescriptionInit>} A promise that resolves with the answer.
 */
export async function createAnswer(pc: RTCPeerConnection, offer: RTCSessionDescriptionInit): Promise<RTCSessionDescriptionInit> {
  await pc.setRemoteDescription(new RTCSessionDescription(offer));
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  console.log('Received offer, created and set local answer.');
  return answer;
}
