"use client"
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { PlaceHolderImages } from '@/lib/placeholder-images';

export type OverlayType = 'text' | 'image' | 'logo' | 'ticker';

export interface Overlay {
  id: string;
  type: OverlayType;
  name: string;
  visible: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  content: string;
  fontSize?: number;
  color?: string;
  fontFamily?: string;
}

export interface Scene {
  id: string;
  name: string;
  overlays: Overlay[];
}

interface StreamState {
  scenes: Scene[];
  activeSceneId: string | null;
  selectedOverlayId: string | null;
}

interface StreamActions {
  setActiveScene: (id: string) => void;
  setSelectedOverlayId: (id: string | null) => void;
  addScene: (name: string) => void;
  duplicateScene: (id: string) => void;
  deleteScene: (id: string) => void;
  updateSceneName: (id: string, name: string) => void;
  addOverlay: (sceneId: string, type: OverlayType) => void;
  updateOverlay: (overlay: Partial<Overlay> & { id: string }) => void;
  deleteOverlay: (id: string) => void;
  setOverlays: (overlays: Overlay[]) => void;
}

const logoPlaceholder = PlaceHolderImages.find(p => p.id === 'logo-placeholder');

const defaultOverlays: Overlay[] = [
  { id: 'default-logo-1', type: 'logo', name: 'Default Logo', visible: true, x: 50, y: 50, width: 200, height: 100, rotation: 0, opacity: 1, content: logoPlaceholder?.imageUrl || '' },
  { id: 'default-text-1', type: 'text', name: 'Main Title', visible: true, x: 50, y: 650, width: 800, height: 50, rotation: 0, opacity: 1, content: 'Live Stream Starting Soon', fontSize: 48, color: '#FFFFFF', fontFamily: 'Inter' },
];

const defaultScenes: Scene[] = [
  { id: 'scene-1', name: 'Starting Soon', overlays: defaultOverlays },
  { id: 'scene-2', name: 'Main Camera', overlays: [
    { id: 'default-logo-2', type: 'logo', name: 'Corner Logo', visible: true, x: 1700, y: 50, width: 200, height: 100, rotation: 0, opacity: 0.9, content: logoPlaceholder?.imageUrl || '' }
  ] },
  { id: 'scene-3', name: 'Be Right Back', overlays: [
    { id: 'brb-text', type: 'text', name: 'BRB Message', visible: true, x: 660, y: 515, width: 600, height: 50, rotation: 0, opacity: 1, content: 'Be Right Back', fontSize: 60, color: '#FFFFFF', fontFamily: 'Inter' }
  ] },
];

export const useStreamStore = create<StreamState & StreamActions>()(
  immer((set, get) => ({
    scenes: defaultScenes,
    activeSceneId: defaultScenes[0]?.id || null,
    selectedOverlayId: null,

    setActiveScene: (id) => set({ activeSceneId: id, selectedOverlayId: null }),
    setSelectedOverlayId: (id) => set({ selectedOverlayId: id }),

    addScene: (name) => {
      const newId = `scene-${Date.now()}`;
      set((state) => {
        state.scenes.push({ id: newId, name, overlays: [] });
      });
      set({ activeSceneId: newId });
    },

    duplicateScene: (id) => {
      const sceneToDuplicate = get().scenes.find((s) => s.id === id);
      if (!sceneToDuplicate) return;

      const newScene: Scene = {
        ...sceneToDuplicate,
        id: `scene-${Date.now()}`,
        name: `${sceneToDuplicate.name} (Copy)`,
        overlays: sceneToDuplicate.overlays.map(o => ({...o, id: `${o.type}-${Date.now()}-${Math.random()}`}))
      };

      set((state) => {
        state.scenes.push(newScene);
      });
    },

    deleteScene: (id) => {
      set((state) => {
        state.scenes = state.scenes.filter((s) => s.id !== id);
        if (state.activeSceneId === id) {
          state.activeSceneId = state.scenes[0]?.id || null;
          state.selectedOverlayId = null;
        }
      });
    },
    
    updateSceneName: (id, name) => {
        set(state => {
            const scene = state.scenes.find(s => s.id === id);
            if (scene) {
                scene.name = name;
            }
        });
    },

    addOverlay: (sceneId, type) => {
      const newOverlay: Overlay = {
        id: `${type}-${Date.now()}`,
        type,
        name: `New ${type}`,
        visible: true,
        x: 100,
        y: 100,
        width: type === 'text' || type === 'ticker' ? 400 : 200,
        height: 100,
        rotation: 0,
        opacity: 1,
        content: type === 'text' ? 'New Text' : type === 'ticker' ? 'New Ticker... ' : logoPlaceholder?.imageUrl || '',
        ...(type === 'text' || type === 'ticker' ? { fontSize: 24, color: '#FFFFFF', fontFamily: 'Inter' } : {})
      };
      set(state => {
        const scene = state.scenes.find(s => s.id === sceneId);
        if (scene) {
          scene.overlays.push(newOverlay);
        }
      });
    },
    
    updateOverlay: (overlayUpdate) => {
      set(state => {
        const scene = state.scenes.find(s => s.id === state.activeSceneId);
        if (scene) {
          const overlayIndex = scene.overlays.findIndex(o => o.id === overlayUpdate.id);
          if (overlayIndex > -1) {
            scene.overlays[overlayIndex] = { ...scene.overlays[overlayIndex], ...overlayUpdate };
          }
        }
      });
    },

    deleteOverlay: (id) => {
      set(state => {
        const scene = state.scenes.find(s => s.id === state.activeSceneId);
        if (scene) {
          scene.overlays = scene.overlays.filter(o => o.id !== id);
        }
        if (state.selectedOverlayId === id) {
          state.selectedOverlayId = null;
        }
      });
    },

    setOverlays: (overlays) => {
      set(state => {
        const scene = state.scenes.find(s => s.id === state.activeSceneId);
        if (scene) {
          scene.overlays = overlays;
        }
      });
    }
  }))
)
