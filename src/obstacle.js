"use strict";
class Obstacle extends Vehicle {
  constructor(x, y, radius, kind = 'tree') {
    super(x, y); this.radius = radius; this.kind = kind; this.maxSpeed = 0; this.maxForce = 0;
  }
}
