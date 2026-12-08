// 页面入口：挂载 640×360 书房插画、背景音乐、阅读弹窗与门外风景弹窗。
import '@fontsource/pixelify-sans/latin-500.css';
import '@fontsource/pixelify-sans/latin-600.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/vt323/latin-400.css';
import './style.css';
import { mountMusic } from './music';
import { mountReadingPanel } from './readingPanel';
import { mountStudy, type SceneManifest } from './study';
import studySceneData from './study-scene.json';
import { createMonitorController } from './monitorView';
import { mountOutsideView } from './outsideView';

function element<T extends HTMLElement>(id: string): T {
  const result = document.getElementById(id);
  if (!result) throw new Error(`Missing element: ${id}`);
  return result as T;
}

const scene = element('study-scene');
const art = element('study-art');
const sceneManifest = studySceneData as SceneManifest;
const monitor = createMonitorController(sceneManifest);
mountStudy(scene, art, sceneManifest, monitor ? [monitor.hotspot] : []);
monitor?.mountScreen(art);
mountMusic(element<HTMLAudioElement>('study-music'), element<HTMLButtonElement>('music-toggle'));
mountReadingPanel(element<HTMLDialogElement>('section-dialog'));
mountOutsideView(element<HTMLDialogElement>('door-dialog'));
