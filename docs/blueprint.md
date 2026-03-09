# **App Name**: StreamFlow Control

## Core Features:

- Operator Dashboard: Centralized dashboard for live video preview, scene/overlay management, restream controls, and real-time performance statistics.
- Live Overlay Editor: Intuitive drag-and-drop interface for creating and managing custom graphic overlays (text, image, logo, ticker) with real-time video rendering.
- Dynamic Scene Manager: Tools to create, edit, duplicate, and instantly switch between multiple pre-configured scenes, each with distinct video sources and layered overlays.
- Multi-Platform Restreaming Engine: Automated system to push the composed live stream to various RTMP destinations (e.g., YouTube, Facebook, custom URLs) via FFmpeg.
- Ultra-Low Latency WebRTC Ingest: Robust WebRTC implementation for ingesting live video feeds with sub-200ms latency, handling peer connections, ICE candidates, and track management using Firebase Firestore for signaling.
- AI-Powered Overlay Content Suggestions: An AI-driven tool that suggests relevant dynamic text content for tickers or informational overlays based on user-specified topics, keywords, or trending data.
- Stream Recording: Functionality to record the live output stream to MP4 format, offering options for local saving or integration with cloud storage providers.
- Stream Quality Management: Allows operators to select stream resolution (720p, 1080p) and bitrate presets for the outgoing stream.

## Style Guidelines:

- Color scheme: Dark. Emphasizing a professional, focused control room environment to minimize eye strain during long operations. Hue choice aligns with technology and stability.
- Primary accent color: '#3388B3' (A deep, technical blue). Chosen to convey trust, efficiency, and advanced technology for active states and critical information.
- Background color: '#1F2629' (A very dark desaturated blue). Provides a subtle foundation that supports readability of lighter text and vibrant accents.
- Secondary accent color: '#4DC6AC' (A vibrant aqua-green). Used for highlights, interactive elements, and positive status indicators to provide dynamic contrast against the dark background and primary blue.
- Headline and body font: 'Inter' (sans-serif). Selected for its modern, clean, and highly legible characteristics, ensuring clarity across all UI elements and real-time data displays, crucial for a professional control room.
- Utilize minimalist, modern, and universally recognizable line-based icons for clear function identification within the control interface. Emphasize clarity and intuitiveness over intricate design.
- Modular and highly customizable dashboard layout using a grid system, allowing operators to arrange panels for video previews, controls, and data feeds according to their workflow. Focus on dense but organized information display.
- Implement subtle, swift animations for scene transitions and overlay activations to provide instant visual feedback without causing distraction. Real-time data visualization should include smooth, non-intrusive updates.