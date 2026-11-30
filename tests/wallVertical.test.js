import { describe, it, expect } from 'vitest';
import { wallVerticalLock, wallVerticalAttackAt, verticalAttackDue, isNearVertical } from '../src/core/wallVertical.js';
import { BALL_SPEED, WALL_VERTICAL_MIN } from '../src/config.js';

const CHANCE = 0.75;

const dir = (ratio, sign = 1) => [Math.sqrt(1 - ratio * ratio) * BALL_SPEED, sign * ratio * BALL_SPEED];

describe('Ataque vertical en paredes', () => {
  it('con la marca, 95 % justo y rnd bajo, sale en vertical recta', () => {
    const [vx, vy] = dir(WALL_VERTICAL_MIN);
    expect(wallVerticalLock(vx, vy, true, 0, CHANCE)).toEqual({ vx: 0, vy: BALL_SPEED });
  });
  it('sin la marca (tiro apuntado) nunca se activa', () => {
    const [vx, vy] = dir(0.99);
    expect(wallVerticalLock(vx, vy, false, 0, CHANCE)).toBeNull();
    expect(wallVerticalLock(vx, vy, undefined, 0, CHANCE)).toBeNull();
  });
  it('con 94 % no se activa aunque tenga la marca', () => {
    const [vx, vy] = dir(0.94);
    expect(wallVerticalLock(vx, vy, true, 0, CHANCE)).toBeNull();
  });
  it('respeta la probabilidad con rnd inyectado y el sentido de vy', () => {
    const [vx, vy] = dir(0.99, -1);
    expect(wallVerticalLock(vx, vy, true, CHANCE - 0.01, CHANCE)).toEqual({ vx: 0, vy: -BALL_SPEED });
    expect(wallVerticalLock(vx, vy, true, CHANCE, CHANCE)).toBeNull();
  });
  it('la probabilidad por defecto es 0,75', () => {
    expect(wallVerticalLock(0, -300, true, 0.74)).toEqual({ vx: 0, vy: -BALL_SPEED });
    expect(wallVerticalLock(0, -300, true, 0.75)).toBeNull();
  });
  it('velocidad cero no rompe', () => {
    expect(wallVerticalLock(0, 0, true, 0, CHANCE)).toBeNull();
    expect(isNearVertical(0, 0)).toBe(false);
  });
  it('isNearVertical: umbral del 95 %', () => {
    expect(isNearVertical(...dir(0.96))).toBe(true);
    expect(isNearVertical(...dir(0.94))).toBe(false);
  });
  it('umbral propio: 4 o 5 al azar (50/50)', () => {
    expect(wallVerticalAttackAt(0)).toBe(4);
    expect(wallVerticalAttackAt(0.49)).toBe(4);
    expect(wallVerticalAttackAt(0.5)).toBe(5);
    expect(wallVerticalAttackAt(0.99)).toBe(5);
  });
  it('verticalAttackDue: umbral propio o el normal de 6', () => {
    expect(verticalAttackDue(3, 4, 6)).toBe(false);
    expect(verticalAttackDue(4, 4, 6)).toBe(true);
    expect(verticalAttackDue(4, 5, 6)).toBe(false);
    expect(verticalAttackDue(5, 5, 6)).toBe(true);
    expect(verticalAttackDue(5, undefined, 6)).toBe(false);
    expect(verticalAttackDue(6, null, 6)).toBe(true);
  });
});
