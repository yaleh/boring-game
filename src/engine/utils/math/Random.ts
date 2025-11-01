/**
 * High-performance random number generation for games
 * Seeded and unseeded options with deterministic behavior for testing
 */

export class Random {
  private seed: number;
  private hasSpare: boolean;
  private spare: number;

  constructor(seed: number = Date.now()) {
    this.seed = seed >>> 0;
    this.hasSpare = false;
    this.spare = 0;
  }

  /**
   * Generate random float between 0 and 1
   */
  next(): number {
    if (this.hasSpare) {
      this.hasSpare = false;
      return this.spare;
    }

    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    this.spare = (this.seed * 1664525 + 1013904223) >>> 0;

    return ((this.seed >>> 0) + (this.spare >>> 0)) / 4294967296;
  }

  /**
   * Generate random integer between min (inclusive) and max (exclusive)
   */
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min)) + min;
  }

  /**
   * Generate random integer between min and max (inclusive)
   */
  nextIntInclusive(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  /**
   * Generate random float between min and max
   */
  nextFloat(min: number, max: number): number {
    return this.next() * (max - min) + min;
  }

  /**
   * Generate random boolean
   */
  nextBoolean(): boolean {
    return this.next() > 0.5;
  }

  /**
   * Random sign (-1 or 1)
   */
  nextSign(): number {
    return this.nextBoolean() ? 1 : -1;
  }

  /**
   * Normalized random vector on unit circle
   */
  nextUnitVector(): [number, number] {
    const angle = this.next() * Math.PI * 2;
    return [Math.cos(angle), Math.sin(angle)];
  }

  /**
   * Random vector within a range
   */
  nextVector(min: number, max: number): [number, number, number] {
    return [
      this.nextFloat(min, max),
      this.nextFloat(min, max),
      this.nextFloat(min, max)
    ];
  }

  /**
   * Random normal distribution (Box-Muller transform)
   */
  nextGaussian(mean: number = 0, stdDev: number = 1): number {
    if (this.hasSpare) {
      this.hasSpare = false;
      return this.spare * stdDev + mean;
    }

    let u: number, v: number, s: number;

    do {
      u = this.next() * 2 - 1;
      v = this.next() * 2 - 1;
      s = u * u + v * v;
    } while (s === 0 || s >= 1);

    const mul = Math.sqrt((-2 * Math.log(s)) / s);
    this.spare = v * mul;
    this.hasSpare = true;
    return mean + stdDev * u * mul;
  }

  /**
   * Random choice from array
   */
  choice<T>(array: T[]): T {
    return array[this.nextInt(0, array.length)];
  }

  /**
   * Shuffle array in-place (Fisher-Yates)
   */
  shuffle<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i + 1);
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  /**
   * Weighted random choice
   */
  weightedChoice<T>(items: { item: T; weight: number }[]): T {
    const totalWeight = items.reduce((sum, i) => sum + i.weight, 0);
    let r = this.nextFloat(0, totalWeight);

    for (const { item, weight } of items) {
      r -= weight;
      if (r <= 0) {
        return item;
      }
    }

    return items[items.length - 1].item;
  }
}
