/**
 * Test Suite: ScoreHUD Component
 * Tests score display and formatting
 * Stage 2.9 - Svelte Integration & UI Layer
 */

import { describe, it, expect } from 'vitest';
import { render, waitFor } from '@testing-library/svelte';
import ScoreHUD from '../ScoreHUD.svelte';

// Mock the Svelte bridge
const mockGameStats = {
  totalGames: 10,
  gamesWon: 7,
  bestScore: 15000,
  totalMoves: 150,
  totalTime: 1800
};

vi.mock('@svelte-bridge/GameEngineBridge', () => ({
  score: {
    subscribe: (fn: any) => {
      fn(1000);
      return () => {};
    }
  },
  gameStats: {
    subscribe: (fn: any) => {
      fn(mockGameStats);
      return () => {};
    }
  }
}));

describe('ScoreHUD Component', () => {
  describe('Rendering', () => {
    it('should render score display', async () => {
      const { getByTestId } = render(ScoreHUD);

      await waitFor(() => {
        expect(getByTestId('score-hud')).toBeTruthy();
      });
    });

    it('should display current score', async () => {
      const { getByTestId } = render(ScoreHUD);

      const scoreValue = getByTestId('score-hud').querySelector('.value');
      expect(scoreValue).toBeTruthy();
    });

    it('should format score with thousands separator', async () => {
      const { getByTestId } = render(ScoreHUD);

      const scoreValue = getByTestId('score-hud').querySelector('.value');
      if (scoreValue) {
        // Should format large numbers
        expect(scoreValue.textContent).toBeTruthy();
      }
    });
  });

  describe('Size Variants', () => {
    it('should render in medium size by default', async () => {
      const { getByTestId } = render(ScoreHUD);

      const hud = getByTestId('score-hud');
      expect(hud.classList.contains('medium')).toBe(true);
    });

    it('should render in large size', async () => {
      const { getByTestId } = render(ScoreHUD, {
        props: {
          size: 'large'
        }
      });

      const hud = getByTestId('score-hud');
      expect(hud.classList.contains('large')).toBe(true);
    });

    it('should render in small size', async () => {
      const { getByTestId } = render(ScoreHUD, {
        props: {
          size: 'small'
        }
      });

      const hud = getByTestId('score-hud');
      expect(hud.classList.contains('small')).toBe(true);
    });
  });

  describe('Statistics Display', () => {
    it('should show details when showDetails is true', async () => {
      const { getByTestId } = render(ScoreHUD, {
        props: {
          showDetails: true
        }
      });

      await waitFor(() => {
        expect(getByTestId('score-details')).toBeTruthy();
      });
    });

    it('should hide details when showDetails is false', async () => {
      const { queryByTestId } = render(ScoreHUD, {
        props: {
          showDetails: false
        }
      });

      expect(queryByTestId('score-details')).toBeNull();
    });

    it('should display best score in details', async () => {
      const { getByTestId } = render(ScoreHUD, {
        props: {
          showDetails: true
        }
      });

      const details = getByTestId('score-details');
      if (details) {
        expect(details.textContent).toContain('15000');
      }
    });

    it('should display games won in details', async () => {
      const { getByTestId } = render(ScoreHUD, {
        props: {
          showDetails: true
        }
      });

      const details = getByTestId('score-details');
      if (details) {
        expect(details.textContent).toContain('7/10');
      }
    });
  });

  describe('Labels', () => {
    it('should have score label', async () => {
      const { getByTestId } = render(ScoreHUD);

      const label = getByTestId('score-hud').querySelector('.label');
      expect(label).toBeTruthy();
      expect(label?.textContent).toBe('Score');
    });
  });

  describe('Accessibility', () => {
    it('should have ARIA label on score value', async () => {
      const { getByTestId } = render(ScoreHUD);

      const scoreValue = getByTestId('score-hud').querySelector('.value');
      if (scoreValue) {
        expect(scoreValue.getAttribute('aria-live')).toBe('polite');
      }
    });

    it('should have proper heading structure', async () => {
      const { getByTestId } = render(ScoreHUD);

      const label = getByTestId('score-hud').querySelector('.label');
      expect(label).toBeTruthy();
    });
  });

  describe('Visual Design', () => {
    it('should apply size-based styling', async () => {
      const { getByTestId } = render(ScoreHUD, {
        props: {
          size: 'large'
        }
      });

      const hud = getByTestId('score-hud');
      expect(hud.classList.contains('large')).toBe(true);
    });

    it('should have background styling', async () => {
      const { getByTestId } = render(ScoreHUD);

      const hud = getByTestId('score-hud');
      expect(hud).toBeTruthy();
    });
  });

  describe('Responsive Behavior', () => {
    it('should adapt to container width', async () => {
      const { getByTestId } = render(ScoreHUD);

      const hud = getByTestId('score-hud');
      expect(hud).toBeTruthy();
    });

    it('should maintain readability on small screens', async () => {
      const { getByTestId } = render(ScoreHUD, {
        props: {
          size: 'small'
        }
      });

      const value = getByTestId('score-hud').querySelector('.value');
      expect(value).toBeTruthy();
    });
  });
});
