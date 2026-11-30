import { describe, it, expect } from 'vitest';
import { orbTremor } from '../src/core/tremor.js';

describe('temblor de los orbes', () => {
  it('es pequeño, suave y no se acumula', () => {
    let maxStep = 0;
    let prev = orbTremor(0, 3, 1);
    for (let t = 0.016; t < 20; t += 0.016) {
      const o = orbTremor(t, 3, 1);
      expect(Math.abs(o.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(o.y)).toBeLessThanOrEqual(1);
      maxStep = Math.max(maxStep, Math.abs(o.x - prev.x), Math.abs(o.y - prev.y));
      prev = o;
    }
    expect(maxStep).toBeLessThan(0.35); // por fotograma: nada de vibración brusca
  });

  it('se apaga con 0 y cada orbe tiene su fase', () => {
    expect(orbTremor(1.234, 2, 0)).toEqual({ x: 0, y: 0 });
    expect(orbTremor(1.234, 1, 1)).not.toEqual(orbTremor(1.234, 2, 1));
  });

  it('no consume números aleatorios (no altera ninguna semilla)', () => {
    const real = Math.random;
    let calls = 0;
    Math.random = () => (calls++, 0.5);
    try {
      orbTremor(1, 1, 1);
    } finally {
      Math.random = real;
    }
    expect(calls).toBe(0);
  });
});
