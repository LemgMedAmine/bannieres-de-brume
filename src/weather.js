"use strict";
class Weather {
  constructor(kind = 'cloudy') { this.set(kind); }
  set(kind) { this.kind = Config.weather[kind] ? kind : 'cloudy'; Object.assign(this, Config.weather[this.kind]); }
  modifiers(unit) {
    const exhaustion = unit.stamina < 15 ? 0.63 : 1;
    return { speed: this.speed * exhaustion, sight: this.sight, fatigue: this.fatigue, grip: this.grip };
  }
}
