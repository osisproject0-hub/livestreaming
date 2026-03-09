'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface AppContextType {
  activeStreamId: string | null;
  setActiveStreamId: (id: string | null) => void;
  activeSceneId: string | null;
  setActiveSceneId: (id: string | null) => void;
  selectedOverlayId: string | null;
  setSelectedOverlayId: (id: string | null) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [activeStreamId, setActiveStreamId] = useState<string | null>(null);
  const [activeSceneId, setActiveSceneIdState] = useState<string | null>(null);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);

  const setActiveSceneId = (id: string | null) => {
    setActiveSceneIdState(id);
    setSelectedOverlayId(null); // Reset selected overlay when scene changes
  };

  const value = {
    activeStreamId,
    setActiveStreamId,
    activeSceneId,
    setActiveSceneId,
    selectedOverlayId,
    setSelectedOverlayId,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
