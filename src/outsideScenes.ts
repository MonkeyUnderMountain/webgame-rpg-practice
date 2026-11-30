export type OutsideMood = 'day' | 'dusk' | 'night';

export type OutsideLayer = {
  id: string;
  src: string;
  zIndex: number;
  kind?: 'static' | 'clouds' | 'sprite' | 'particles';
  frames?: number;
  frameDurationMs?: number;
};

export type OutsideSceneSpec = {
  id: string;
  title: string;
  caption: string;
  mood: OutsideMood;
  image: string;
  focalPoint?: string;
  layers?: OutsideLayer[];
};

export const OUTSIDE_SCENES: OutsideSceneSpec[] = [
  {
    id: 'sky-islands',
    title: 'Sky Archipelago',
    caption: 'Beyond the study door — floating meadows beneath a quiet sky.',
    mood: 'day',
    image: 'art/study/outside/sky-islands.jpg',
    focalPoint: '54% 50%',
  },
];