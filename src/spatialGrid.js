"use strict";
class SpatialGrid {
  constructor(cellSize = 120) { this.cellSize = cellSize; this.cells = new Map(); }
  key(x, y) { return Math.floor(x / this.cellSize) + ',' + Math.floor(y / this.cellSize); }
  rebuild(entities) {
    for (const bucket of this.cells.values()) bucket.length = 0;
    for (const entity of entities) {
      if (!entity.alive) continue;
      const key = this.key(entity.pos.x, entity.pos.y);
      let cell = this.cells.get(key);
      if (!cell) { cell = []; this.cells.set(key, cell); }
      cell.push(entity);
    }
  }
  query(x, y, radius, result = []) {
    result.length = 0;
    const s = this.cellSize, r2 = radius * radius;
    for (let cy = Math.floor((y - radius) / s); cy <= Math.floor((y + radius) / s); cy++) {
      for (let cx = Math.floor((x - radius) / s); cx <= Math.floor((x + radius) / s); cx++) {
        const cell = this.cells.get(cx + ',' + cy);
        if (!cell) continue;
        for (const entity of cell) {
          const dx = x - entity.pos.x, dy = y - entity.pos.y;
          if (dx * dx + dy * dy <= r2) result.push(entity);
        }
      }
    }
    return result;
  }
}
