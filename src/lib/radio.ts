import { useSyncExternalStore } from 'react';
import { RADIO_URL } from './clubStatus';

/**
 * Eén radiospeler voor de hele site (13-12-2026): de homepage-kaart en /live delen hetzelfde audio-element, zodat het geluid
 * doorloopt als je van pagina wisselt. Telefoon (iOS): play() moet direct in de tik gebeuren, dus vóór play() niets awaiten.
 * Stoppen = bron weg, zodat opnieuw starten live is en niet een oude buffer afspeelt.
 */
export type RadioStand = 'uit' | 'laadt' | 'speelt';

let audio: HTMLAudioElement | null = null;
let stand: RadioStand = 'uit';
const luisteraars = new Set<() => void>();

function zet(s: RadioStand) {
  if (s === stand) return;
  stand = s;
  luisteraars.forEach((f) => f());
}

function element(): HTMLAudioElement {
  if (audio) return audio;
  const a = new Audio();
  a.preload = 'none';
  a.addEventListener('playing', () => zet('speelt'));
  a.addEventListener('waiting', () => { if (a.getAttribute('src')) zet('laadt'); });
  a.addEventListener('pause', () => zet('uit'));
  a.addEventListener('error', () => { if (a.getAttribute('src')) zet('uit'); });
  audio = a;
  return a;
}

export function startRadio(titel?: string) {
  const a = element();
  a.src = `${RADIO_URL}?t=${Date.now()}`;
  zet('laadt');
  a.play().catch(() => zet('uit'));
  const ms = (navigator as any).mediaSession;
  if (ms && (window as any).MediaMetadata) {
    ms.metadata = new (window as any).MediaMetadata({
      title: titel || 'Deep SamSo Radio',
      artist: 'Deepstepper',
      album: 'Deep SamSo Club 24/7',
      artwork: [{ src: '/images/beta/club-poster-v1.jpg', sizes: '1280x720', type: 'image/jpeg' }],
    });
  }
}

export function stopRadio() {
  if (!audio) return;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  zet('uit');
}

export function wisselRadio(titel?: string) {
  if (stand === 'uit') startRadio(titel); else stopRadio();
}

export function useRadio(): RadioStand {
  return useSyncExternalStore(
    (f) => { luisteraars.add(f); return () => { luisteraars.delete(f); }; },
    () => stand,
    () => 'uit',
  );
}
