/** Spieluhr mit Tempo und Pause (Spec Töwerland, „Zeit und Kalender“). */
import { START_MINUTE, advance, type Speed } from "./calendar.ts";

export class Clock {
  /** Spielminuten seit Spieltag 1, 00:00 */
  minute = START_MINUTE;
  speed: Exclude<Speed, 0> = 1;
  paused = false;

  /** Uhr um realMs echte Millisekunden weiterlaufen lassen; gibt vergangene Spielminuten zurück. */
  tick(realMs: number): number {
    if (this.paused) return 0;
    // große Sprünge (z. B. Tab im Hintergrund) begrenzen
    const dm = advance(Math.min(realMs, 250), this.speed);
    this.minute += dm;
    return dm;
  }

  setSpeed(s: Speed): void {
    if (s === 0) this.paused = true;
    else {
      this.speed = s;
      this.paused = false;
    }
  }
}
