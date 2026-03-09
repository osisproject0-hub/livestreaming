'use client';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  Firestore,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { setDocumentNonBlocking, addDocumentNonBlocking, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import type { Overlay, OverlayType, Scene } from './types';
import { PlaceHolderImages } from '@/lib/placeholder-images';

const logoPlaceholder = PlaceHolderImages.find(p => p.id === 'logo-placeholder');


// SCENES
export function addScene(db: Firestore, userId: string, streamId: string, name: string) {
    const scenesRef = collection(db, 'users', userId, 'streams', streamId, 'scenes');
    return addDocumentNonBlocking(scenesRef, {
        name,
        streamId,
        operatorId: userId,
        // other fields will be added by Firestore rules or have defaults
    });
}

export async function duplicateScene(db: Firestore, userId: string, streamId: string, sceneToDuplicate: Scene) {
    if (!sceneToDuplicate) return;

    const batch = writeBatch(db);

    // Create new scene
    const newSceneRef = doc(collection(db, 'users', userId, 'streams', streamId, 'scenes'));
    const newSceneData = {
        ...sceneToDuplicate,
        id: newSceneRef.id,
        name: `${sceneToDuplicate.name} (Salinan)`,
    };
    delete (newSceneData as any).overlays; // Don't store subcollection in document
    batch.set(newSceneRef, newSceneData);


    // Copy overlays
    if (sceneToDuplicate.overlays) {
        for (const overlay of sceneToDuplicate.overlays) {
            const newOverlayRef = doc(collection(db, 'users', userId, 'streams', streamId, 'overlays'));
            const newOverlayData = {
                ...overlay,
                id: newOverlayRef.id,
                sceneId: newSceneRef.id, // Link to new scene
            };
            batch.set(newOverlayRef, newOverlayData);
        }
    }
    
    await batch.commit();
}


export function deleteScene(db: Firestore, userId: string, streamId: string, sceneId: string) {
    const sceneRef = doc(db, 'users', userId, 'streams', streamId, 'scenes', sceneId);
    return deleteDocumentNonBlocking(sceneRef);
    // Note: Deleting overlays within the scene should be handled by a Firebase Function or client-side logic that queries and deletes them. For now, this just deletes the scene doc.
}

export function updateSceneName(db: Firestore, userId: string, streamId: string, sceneId: string, name: string) {
    const sceneRef = doc(db, 'users', userId, 'streams', streamId, 'scenes', sceneId);
    return updateDocumentNonBlocking(sceneRef, { name });
}


// OVERLAYS
export function addOverlay(db: Firestore, userId: string, streamId: string, sceneId: string, type: OverlayType) {
    const overlaysRef = collection(db, 'users', userId, 'streams', streamId, 'overlays');
    const newOverlay: Omit<Overlay, 'id'> = {
        type,
        name: `Overlay ${type} baru`,
        visible: true,
        x: 100,
        y: 100,
        width: type === 'text' || type === 'ticker' ? 400 : 200,
        height: 100,
        rotation: 0,
        opacity: 1,
        content: type === 'text' ? 'Teks Baru' : type === 'ticker' ? 'Ticker Baru... ' : logoPlaceholder?.imageUrl || '',
        ...(type === 'text' || type === 'ticker' ? { fontSize: 24, color: '#FFFFFF', fontFamily: 'Inter' } : {}),
        sceneId: sceneId,
        streamId: streamId,
        operatorId: userId,
    };

    return addDocumentNonBlocking(overlaysRef, newOverlay);
}


export function updateOverlay(db: Firestore, userId: string, streamId: string, overlayId: string, data: Partial<Overlay>) {
    const overlayRef = doc(db, 'users', userId, 'streams', streamId, 'overlays', overlayId);
    return updateDocumentNonBlocking(overlayRef, data);
}

export function deleteOverlay(db: Firestore, userId: string, streamId: string, overlayId: string) {
    const overlayRef = doc(db, 'users', userId, 'streams', streamId, 'overlays', overlayId);
    return deleteDocumentNonBlocking(overlayRef);
}
