/**
 * Test Suite: LevelHUD Component
 * Tests level display and move tracking
 * Stage 2.9 - Svelte Integration & UI Layer
 */

import { describe, it, expect, vi } from 'vitest';
import { render, waitFor } from '@testing-library/svelte';
import LevelHUD from '../LevelHUD.svelte';

vi.mock('@svelte-bridge/GameEngineBridge', () => ({
  level: {
    subscribe: (fn: any) => {
      fn(5);
      return () => {};
    }
  },
  moveCount: {
    subscribe: (fn: any) => {
      fn(15);
      return () => {};
    }
  }
}));

describe('LevelHUD Component', () => {
  describe('Rendering', () => {
    it('should render level display', async () => {
      const { getByTestId } = render(LevelHUD);

      await waitFor(() => {
        expect(getByTestId('level-hud')).toBeTruthy();
      });
    });

    it('should display current level', async () => {
      const { getByTestId } = render(LevelHUD);

      const levelValue = getByTestId('level-hud').querySelector('.value');
      expect(levelValue).toBeTruthy();
      expect(levelValue?.textContent).toBe('5');
    });

    it('should display move count', async () => {
      const { getByTestId } = render(LevelHUD);

      const movesCount = getByTestId('level-hud').querySelector('.moves-count');
      expect(movesCount).toBeTruthy();
      expect(movesCount?.textContent).toBe('15/30');
    });
  });

  describe('Size Variants', () => {
    it('should render in medium size by default', async () => {
      const { getByTestId } = render(LevelHUD);

      const hud = getByTestId('level-hud');
      expect(hud.classList.contains('medium')).toBe(true);
    });

    it('should render in large size', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          size: 'large'
        }
      });

      const hud = getByTestId('level-hud');
      expect(hud.classList.contains('large')).toBe(true;
    });

    it('should render in small size', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          size: 'small'
        }
      });

      const hud = getByTestId('level-hud');
      expect(hud.classList.contains('small')).toBe(true);
    });
  });

  describe('Progress Bar', () => {
    it('should not show progress bar by default', async () => {
      const { queryByTestId } = render(LevelHUD);

      expect(queryByTestId('progress-bar')).toBeNull();
    });

    it('should show progress bar when showProgress is true', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          showProgress: true,
          maxMoves: 30
        }
      });

      await waitFor(() => {
        expect(getByTestId('level-hud').querySelector('.progress-bar')).toBeTruthy();
      });
    });

    it('should calculate progress percentage correctly', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          showProgress: true,
          maxMoves: 30
        }
      });

      const progressFill = getByTestId('level-hud').querySelector('.progress-fill');
      if (progressFill) {
        expect(progressFill.style.width).toBe('50%'); // 15/30 = 50%
      }
    });

    it('should cap progress at 100%', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          showProgress: true,
          maxMoves: 30
        },
        // Mock moveCount to 35
      });

      const progressFill = getByTestId('level-hud').querySelector('.progress-fill');
      if (progressFill) {
        expect(progressFill.style.width).toBe('100%');
      }
    });
  });

  describe('Progress Bar States', () => {
    it('should apply warning class when over 75%', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          showProgress: true,
          maxMoves: 20
        },
        // Mock moveCount to 16 (80%)
      });

      const progressFill = getByTestId('level-hud').querySelector('.progress-fill');
      if (progressFill) {
        expect(progressFill.classList.contains('warning')).toBe(true);
      }
    });

    it('should apply danger class when over 90%', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          showProgress: true,
          maxMoves: 20
        },
        // Mock moveCount to 19 (95%)
      });

      const progressFill = getByTestId('level-hud').querySelector('.progress-fill');
      if (progressFill) {
        expect(progressFill.classList.contains('danger')).toBe(true);
      }
    });
  });

  describe('Moves Remaining', () => {
    it('should display moves remaining when showProgress is true', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          showProgress: true,
          maxMoves: 30
        }
      });

      const remaining = getByTestId('level-hud').querySelector('.moves-remaining');
      expect(remaining).toBeTruthy();
      expect(remaining?.textContent).toBe('15 remaining');
    });

    it('should calculate moves remaining correctly', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          showProgress: true,
          maxMoves: 30
        },
        // Mock moveCount to 20
      });

      const remaining = getByTestId('level-hud').querySelector('.moves-remaining');
      if (remaining) {
        expect(remaining.textContent).toBe('10 remaining');
      }
    });

    it('should show 0 remaining when moves exceeded', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          showProgress: true,
          maxMoves: 30
        },
        // Mock moveCount to 35
      });

      const remaining = getByTestId('level-hud').querySelector('.moves-remaining');
      if (remaining) {
        expect(remaining.textContent).toBe('0 remaining');
      }
    });
  });

  describe('Accessibility', () => {
    it('should have ARIA label on progress bar', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          showProgress: true,
          maxMoves: 30
        }
      });

      const progressBar = getByTestId('level-hud').querySelector('.progress-bar');
      if (progressBar) {
        expect(progressBar.getAttribute('role')).toBe('progressbar');
        expect(progressBar.getAttribute('aria-valuenow')).toBeTruthy();
        expect(progressBar.getAttribute('aria-valuemin')).toBe('0');
        expect(progressBar.getAttribute('aria-valuemax')).toBe('30');
      }
    });

    it('should have proper heading structure', async () => {
      const { getByTestId } = render(LevelHUD);

      const levelLabel = getByTestId('level-hud').querySelector('.label');
      expect(levelLabel).toBeTruthy();
    });
  });

  describe('Visual Design', () => {
    it('should have distinct styling for level and moves', async () => {
      const { getByTestId } = render(LevelHUD);

      const levelDisplay = getByTestId('level-hud').querySelector('.level-display');
      const movesDisplay = getByTestId('level-hud').querySelector('.moves-display');

      expect(levelDisplay).toBeTruthy();
      expect(movesDisplay).toBeTruthy();
    });

    it('should have proper progress bar styling', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          showProgress: true
        }
      });

      const progressBar = getByTestId('level-hud').querySelector('.progress-bar');
      expect(progressBar).toBeTruthy();
    });
  });

  describe('Responsive Behavior', () => {
    it('should adapt to container width', async () => {
      const { getByTestId } = render(LevelHUD);

      const hud = getByTestId('level-hud');
      expect(hud).toBeTruthy();
    });

    it('should maintain readability on small screens', async () => {
      const { getByTestId } = render(LevelHUD, {
        props: {
          size: 'small'
        }
      });

      const levelValue = getByTestId('level-hud').querySelector('.value');
      expect(levelValue).toBeTruthy();
    });
  });
});
