'use client';

import { useRef, useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { CameraOff, Loader2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, onSnapshot, setDoc, collection, addDoc, getDocs, deleteDoc } from 'firebase/firestore';

// Konfigurasi STUN server Google
const stunServers = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function WebRTCPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const { activeStreamId } = useApp();
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new');
  
  const signalingRef = useMemoFirebase(() => 
    user && activeStreamId ? doc(db, 'users', user.uid, 'streams', activeStreamId, 'webrtcSignaling', 'control') : null,
    [db, user, activeStreamId]
  );
  
  const iceCandidatesRef = useMemoFirebase(() =>
    user && activeStreamId ? collection(db, 'users', user.uid, 'streams', activeStreamId, 'webrtcSignaling', 'control', 'iceCandidates') : null,
    [db, user, activeStreamId]
  );
  
  const remoteIceCandidatesRef = useMemoFirebase(() =>
    user && activeStreamId ? collection(db, 'users', user.uid, 'streams', activeStreamId, 'webrtcSignaling', 'camera', 'iceCandidates') : null,
    [db, user, activeStreamId]
  );


  useEffect(() => {
    if (!user || !activeStreamId || !signalingRef || !iceCandidatesRef) return;

    // 1. Inisialisasi Peer Connection
    const pc = new RTCPeerConnection(stunServers);
    pcRef.current = pc;
    setConnectionState(pc.connectionState);
    
    pc.onconnectionstatechange = () => setConnectionState(pc.connectionState);

    // 2. Setup stream remote
    if (!remoteStreamRef.current) {
        remoteStreamRef.current = new MediaStream();
    }
    
    pc.ontrack = (event) => {
      event.streams[0].getTracks().forEach(track => {
        remoteStreamRef.current?.addTrack(track);
      });
      if (videoRef.current) {
        videoRef.current.srcObject = remoteStreamRef.current;
      }
    };
    
    // 3. Buat offer
    const createAndSendOffer = async () => {
        try {
            const offerDescription = await pc.createOffer();
            await pc.setLocalDescription(offerDescription);
            
            const offer = {
                sdp: offerDescription.sdp,
                type: offerDescription.type,
            };
            
            await setDoc(signalingRef, { offer }, { merge: true });
        } catch(e) {
            console.error("Gagal membuat offer: ", e);
            toast({ variant: 'destructive', title: 'Gagal Memulai Stream', description: 'Tidak dapat membuat offer WebRTC.' });
        }
    };
    
    createAndSendOffer();


    // 4. Dengarkan answer
    const unsubscribeSignaling = onSnapshot(signalingRef, (snapshot) => {
        const data = snapshot.data();
        if (data?.answer && !pc.currentRemoteDescription) {
            const answerDescription = new RTCSessionDescription(data.answer);
            pc.setRemoteDescription(answerDescription);
        }
    });

    // 5. Handle ICE candidates
    pc.onicecandidate = event => {
        event.candidate && addDoc(iceCandidatesRef, event.candidate.toJSON());
    };
    
    const unsubscribeRemoteIce = onSnapshot(remoteIceCandidatesRef, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
                const candidate = new RTCIceCandidate(change.doc.data());
                pc.addIceCandidate(candidate);
            }
        });
    });

    return () => {
      unsubscribeSignaling();
      unsubscribeRemoteIce();
      pc.close();
      if(remoteStreamRef.current) {
        remoteStreamRef.current.getTracks().forEach(track => track.stop());
        remoteStreamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      pcRef.current = null;
    };
  }, [user, activeStreamId, db, signalingRef, iceCandidatesRef, remoteIceCandidatesRef, toast]);


  const renderContent = () => {
    switch(connectionState) {
        case 'connecting':
        case 'new':
            return (
                <div className="z-10 flex flex-col items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-12 w-12 animate-spin" />
                    <span>Menunggu sinyal dari kamera...</span>
                </div>
            );
        case 'connected':
             return null; // Video is playing
        case 'failed':
        case 'disconnected':
        case 'closed':
             return (
                <div className="z-10 flex flex-col items-center gap-4 rounded-lg bg-black/60 p-4">
                    <CameraOff className="h-16 w-16 text-destructive" />
                    <p className="text-destructive-foreground">Koneksi Kamera Terputus</p>
                </div>
             )
        default:
            return (
                 <div className="z-10 text-muted-foreground">
                   Status: {connectionState}
                </div>
            )
    }
  }


  return (
    <div className="relative flex h-full w-full items-center justify-center bg-black text-white">
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full"
        autoPlay
        playsInline
        muted
      />
      {renderContent()}
    </div>
  );
}
