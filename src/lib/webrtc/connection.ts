// This file will contain the logic for managing the WebRTC connection.

const STUN_SERVERS = {
  iceServers: [
    {
      urls: ["stun:stun.l.google.com:19302"],
    },
  ],
};

const PEER_CONNECTION_CONFIG: RTCConfiguration = {
  ...STUN_SERVERS,
  bundlePolicy: 'max-bundle',
  rtcpMuxPolicy: 'require',
  iceTransportPolicy: 'all',
};

/**
 * Creates and configures a new RTCPeerConnection.
 * @returns {RTCPeerConnection} A new peer connection instance.
 */
export function createPeerConnection(): RTCPeerConnection {
  console.log("Creating new RTCPeerConnection with config:", PEER_CONNECTION_CONFIG);
  const pc = new RTCPeerConnection(PEER_CONNECTION_CONFIG);
  return pc;
}

/**
 * Sets up event listeners for the RTCPeerConnection.
 * @param {RTCPeerConnection} pc - The peer connection instance.
 * @param {(candidate: RTCIceCandidate) => void} onIceCandidate - Callback for when an ICE candidate is found.
 * @param {(track: RTCTrackEvent) => void} onTrack - Callback for when a remote track is received.
 */
export function setupConnectionListeners(
  pc: RTCPeerConnection,
  onIceCandidate: (candidate: RTCIceCandidate) => void,
  onTrack: (track: RTCTrackEvent) => void
) {
  pc.onicecandidate = (event) => {
    if (event.candidate) {
      onIceCandidate(event.candidate);
    }
  };

  pc.ontrack = (event) => {
    onTrack(event);
  };

  pc.oniceconnectionstatechange = () => {
    console.log(`ICE connection state: ${pc.iceConnectionState}`);
  };

  pc.onconnectionstatechange = () => {
    console.log(`Connection state: ${pc.connectionState}`);
  };
}
