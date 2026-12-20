import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Area } from './area.svelte';
import { createGraphics } from './graphics';
import { getGameSpeed } from './settings';

function mockReducedMotion(reduce: boolean): void {
  vi.stubGlobal('matchMedia', () => ({ matches: reduce }));
}

function rect(left: number, top: number): DOMRect {
  return { left, top, right: left, bottom: top, width: 50, height: 50, x: left, y: top } as DOMRect;
}

describe('graphics', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML =
      '<table class="game"><tr><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td></tr></table>';
    document.querySelectorAll('table.game tr').forEach((tr, y) => {
      tr.querySelectorAll('td').forEach((td, x) => {
        td.getBoundingClientRect = () => rect(x * 50 + 10, y * 50 + 20);
      });
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('draws a vertical beam and removes it after the timeout', () => {
    createGraphics().drawLazer(new Area(1, 2), new Area(1, 0));
    const beam = document.querySelector('div.lazer-beam') as HTMLElement;
    expect(beam).not.toBeNull();
    expect(beam.style.left).toEqual('85px');
    expect(beam.style.top).toEqual('45px');
    expect(beam.style.width).toEqual('4px');
    expect(beam.style.height).toEqual('125px');
    vi.advanceTimersByTime(100 * getGameSpeed() - 1);
    expect(document.querySelector('div.lazer-beam')).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(document.querySelector('div.lazer-beam')).toBeNull();
  });

  it('draws a horizontal beam', () => {
    createGraphics().drawLazer(new Area(2, 1), new Area(0, 1));
    const beam = document.querySelector('div.lazer-beam') as HTMLElement;
    expect(beam.style.left).toEqual('35px');
    expect(beam.style.top).toEqual('95px');
    expect(beam.style.width).toEqual('125px');
    expect(beam.style.height).toEqual('4px');
  });

  it('uses the injected timer with the game speed delay', () => {
    const timer = vi.fn();
    createGraphics(timer).drawLazer(new Area(0, 0), new Area(2, 0));
    expect(timer).toHaveBeenCalledWith(expect.any(Function), 100 * getGameSpeed());
  });

  it('does nothing when the table or cell is missing', () => {
    expect(() => createGraphics().drawLazer(new Area(0, 0), new Area(9, 9))).not.toThrow();
    document.body.innerHTML = '';
    expect(() => createGraphics().drawLazer(new Area(0, 0), new Area(1, 0))).not.toThrow();
    expect(document.querySelector('div.lazer-beam')).toBeNull();
  });

  describe('drawLunge', () => {
    beforeEach(() => {
      document.querySelectorAll('table.game td')[4].innerHTML = '<div class="robot"></div>';
    });

    it('nudges the robot towards the target and resets it, scaled by game speed', () => {
      const timer = vi.fn();
      createGraphics(timer).drawLunge(new Area(1, 1), new Area(2, 1));
      const robot = document.querySelector('.robot') as HTMLElement;
      expect(robot.style.getPropertyValue('translate')).toMatch(/^12px/);
      expect(timer).toHaveBeenCalledWith(expect.any(Function), (120 * getGameSpeed()) / 2);
      timer.mock.calls[0][0]();
      expect(robot.style.getPropertyValue('translate')).toMatch(/^0px/);
      timer.mock.calls[1][0]();
      expect(robot.style.getPropertyValue('translate')).toEqual('');
    });

    it('nudges vertically', () => {
      createGraphics(vi.fn()).drawLunge(new Area(1, 1), new Area(1, 0));
      expect((document.querySelector('.robot') as HTMLElement).style.getPropertyValue('translate')).toMatch(/^0px -12px/);
    });

    it('does nothing with reduced motion or without a robot', () => {
      const timer = vi.fn();
      mockReducedMotion(true);
      createGraphics(timer).drawLunge(new Area(1, 1), new Area(2, 1));
      expect((document.querySelector('.robot') as HTMLElement).style.getPropertyValue('translate')).toEqual('');
      mockReducedMotion(false);
      createGraphics(timer).drawLunge(new Area(0, 0), new Area(2, 1));
      expect(timer).not.toHaveBeenCalled();
    });
  });

  describe('drawProjectile', () => {
    it.each(['cannon', 'sniper', 'hunter', 'cannoneer'] as const)('draws a %s projectile and removes it', (kind) => {
      const timer = vi.fn();
      createGraphics(timer).drawProjectile(kind, new Area(0, 0), new Area(2, 0));
      const projectile = document.querySelector(`div.projectile-${kind}`) as HTMLElement;
      expect(projectile).not.toBeNull();
      expect(projectile.style.left).toEqual('30px');
      expect(projectile.style.getPropertyValue('translate')).toMatch(/^100px/);
      expect(timer).toHaveBeenCalledWith(expect.any(Function), 200 * getGameSpeed());
      timer.mock.calls[0][0]();
      expect(document.querySelector('div.projectile')).toBeNull();
    });

    it('draws nothing with reduced motion or missing cells', () => {
      const timer = vi.fn();
      mockReducedMotion(true);
      createGraphics(timer).drawProjectile('cannon', new Area(0, 0), new Area(2, 0));
      mockReducedMotion(false);
      createGraphics(timer).drawProjectile('cannon', new Area(0, 0), new Area(9, 9));
      expect(document.querySelector('div.projectile')).toBeNull();
      expect(timer).not.toHaveBeenCalled();
    });
  });
});
