import type { FilmMoment } from '#source/client/scenes/book-film/film-types';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { treeFoot } from '#source/client/scenes/book-film/page-art';

const FALL_SPEED = 17;
const FIRST_GROWTH = 0.68;
const REST_SECONDS = 3;
const tones = ['#e0ab43', '#8abf6c', '#f0c768', '#c97f2f'];

export class FallingLeaves {
  #count = 0;
  #leaves: ReadonlyArray<FallingLeaf> = [];
  #nextFall = 0;

  draw(context: CanvasRenderingContext2D, moment: FilmMoment): void {
    const { age, depth, drain, elapsed, growth, isStill, swing } = moment;
    if (!isStill && growth > FIRST_GROWTH && drain === 0 && age > this.#nextFall) {
      this.#drop(age);
    }
    this.#leaves = this.#leaves.flatMap((leaf) => movedLeaf(leaf, elapsed));
    for (const leaf of this.#leaves) {
      const height = leaf.y < leaf.end ? 0.45 + 0.55 * Math.abs(Math.cos(leaf.turn * 0.8)) : 0.5;
      context.save();
      Object.assign(context, { globalAlpha: leaf.life * (1 - drain) });
      context.translate(leaf.x - swing * depth * 7, leaf.y);
      context.rotate(Math.sin(leaf.turn) * 0.9);
      context.scale(1, height);
      Object.assign(context, { fillStyle: leaf.tone });
      context.beginPath();
      context.moveTo(-5, 0);
      context.quadraticCurveTo(0, -4, 5, 0);
      context.quadraticCurveTo(0, 4, -5, 0);
      context.fill();
      context.restore();
    }
  }

  #drop(age: number): void {
    const luck = (name: string): number => seededNoise(name, this.#count);
    const leaf = {
      end: treeFoot.y + 4 + luck('end') * 14,
      life: 1,
      tone: tones[this.#count % tones.length] ?? '',
      turn: luck('turn') * 6,
      x: treeFoot.x + (luck('x') - 0.5) * 170,
      y: treeFoot.y - 90 - luck('y') * 50,
    };
    this.#leaves = [...this.#leaves, leaf];
    this.#nextFall = age + 0.8 + luck('wait') * 1.2;
    this.#count += 1;
  }
}

function movedLeaf(leaf: FallingLeaf, elapsed: number): FallingLeaf | [] {
  if (leaf.y >= leaf.end) {
    const life = leaf.life - elapsed / REST_SECONDS;
    return life > 0 ? { ...leaf, life } : [];
  }
  const turn = leaf.turn + elapsed * 2;
  return {
    ...leaf,
    turn,
    x: leaf.x + Math.cos(turn) * elapsed * 14,
    y: leaf.y + elapsed * FALL_SPEED,
  };
}

type FallingLeaf = { end: number; life: number; tone: string; turn: number; x: number; y: number };
