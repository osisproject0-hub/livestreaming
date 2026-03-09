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
  sceneId: string;
  streamId: string;
  operatorId: string;
}

export interface Scene {
  id: string;
  name: string;
  streamId: string;
  operatorId: string;
  overlays?: Overlay[]; // populated client-side
}

export interface Stream {
    id: string;
    name: string;
    operatorId: string;
    // other stream properties
}
