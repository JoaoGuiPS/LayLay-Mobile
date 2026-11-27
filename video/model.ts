import { Track } from '../music/library';

export type VideoEntry = Track & {
  position: number;
  duration: number;
  completed: boolean;
  updatedAt: number;
};

export type DesktopVideo = {
  id: string;
  title: string;
  duration?: number;
};

export function resumeAt(entry: VideoEntry): number {
  if (entry.completed || !Number.isFinite(entry.position) || entry.position < 5) {
    return 0;
  }
  if (entry.duration > 0 && entry.position >= entry.duration - 3) {
    return 0;
  }
  return Math.floor(entry.position);
}
