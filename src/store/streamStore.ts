"use client"
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

interface AppState {
  activeStreamId: string | null; // Assuming one stream for now
  activeSceneId: string | null;
  selectedOverlayId: string | null;
}

interface AppActions {
  setActiveStreamId: (id: string | null) => void;
  setActiveSceneId: (id: string | null) => void;
  setSelectedOverlayId: (id: string | null) => void;
}

export const useAppStore = create<AppState & AppActions>()(
  immer((set) => ({
    activeStreamId: null,
    activeSceneId: null,
    selectedOverlayId: null,

    setActiveStreamId: (id) => set({ activeStreamId: id }),
    setActiveSceneId: (id) => {
        set({ activeSceneId: id, selectedOverlayId: null });
    },
    setSelectedOverlayId: (id) => set({ selectedOverlayId: id }),
  }))
)
