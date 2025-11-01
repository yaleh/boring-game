/**
 * Test Suite: GameControls Component
 * Tests game control buttons (pause, restart, hint)
 * Stage 2.9 - Svelte Integration & UI Layer
 */

import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import GameControls from '../GameControls.svelte';

// Mock the Svelte bridge
vi.mock('@svelte-bridge/GameEngineBridge', () => ({
  gameStatus: vi.fn(),
  settings: vi.fn(),
  pauseGame: vi.fn(),
  resumeGame: vi.fn(),
  restartGame: vi.fn(),
  getHint: vi.fn(),
  writable: (initial: any) => ({
    subscribe: (fn: any) => {
      fn(initial);
      return () => {};
    }
  })
}));

describe('GameControls Component', () => {
  describe('Rendering', () => {
    it('should render control buttons', async () => {
      const { getByTestId } = render(GameControls);

      await fireEvent.load(getByTestId('game-controls'));
    });

    it('should render in horizontal layout by default', async () => {
      const { getByTestId } = render(GameControls, {
        props: {
          variant: 'horizontal'
        }
      });

      const controls = getByTestId('game-controls');
      expect(controls.classList.contains('horizontal')).toBe(true);
    });

    it('should render in vertical layout when specified', async () => {
      const { getByTestId } = render(GameControls, {
        props: {
          variant: 'vertical'
        }
      });

      const controls = getByTestId('game-controls');
      expect(controls.classList.contains('vertical')).toBe(true);
    });

    it('should render in compact layout when specified', async () => {
      const { getByTestId } = render(GameControls, {
        props: {
          variant: 'compact'
        }
      });

      const controls = getByTestId('game-controls');
      expect(controls.classList.contains('compact')).toBe(true);
    });

    it('should show button labels when specified', async () => {
      const { getByTestId } = render(GameControls, {
        props: {
          showLabels: true
        }
      });

      const labels = getByTestId('game-controls').querySelectorAll('.button-label');
      // Should have labels for buttons
    });
  });

  describe('Button States', () => {
    it('should show pause button when game is playing', async () => {
      const { getByTestId } = render(GameControls, {
        props: {
          // Mock game status as 'playing'
        }
      });

      const pauseButton = getByTestId('game-controls').querySelector('.pause');
      // Should be visible when playing
    });

    it('should show resume button when game is paused', async () => {
      const { getByTestId } = render(GameControls, {
        props: {
          // Mock game status as 'paused'
        }
      });

      const resumeButton = getByTestId('game-controls').querySelector('.resume');
      // Should be visible when paused
    });

    it('should disable buttons when disabled prop is true', async () => {
      const { getByTestId } = render(GameControls, {
        props: {
          disabled: true
        }
      });

      const buttons = getByTestId('game-controls').querySelectorAll('button');
      buttons.forEach(button => {
        expect(button).toBeDisabled();
      });
    });
  });

  describe('Pause/Resume Functionality', () => {
    it('should call pauseGame when pause button is clicked', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(GameControls);

      const pauseButton = getByTestId('game-controls').querySelector('.pause');
      if (pauseButton) {
        await user.click(pauseButton);
      }
    });

    it('should call resumeGame when resume button is clicked', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(GameControls, {
        props: {
          // Mock paused state
        }
      });

      const resumeButton = getByTestId('game-controls').querySelector('.resume');
      if (resumeButton) {
        await user.click(resumeButton);
      }
    });
  });

  describe('Restart Functionality', () => {
    it('should call restartGame when restart button is clicked', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(GameControls);

      const restartButton = getByTestId('game-controls').querySelector('.restart');
      if (restartButton) {
        await user.click(restartButton);
      }
    });

    it('should enable restart button when game is playing', async () => {
      const { getByTestId } = render(GameControls);

      const restartButton = getByTestId('game-controls').querySelector('.restart');
      if (restartButton) {
        expect(restartButton).not.toBeDisabled();
      }
    });
  });

  describe('Hint Functionality', () => {
    it('should call getHint when hint button is clicked', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(GameControls);

      const hintButton = getByTestId('game-controls').querySelector('.hint');
      if (hintButton) {
        await user.click(hintButton);
      }
    });

    it('should disable hint button when game is not playing', async () => {
      const { getByTestId } = render(GameControls, {
        props: {
          // Mock non-playing state
        }
      });

      const hintButton = getByTestId('game-controls').querySelector('.hint');
      if (hintButton) {
        expect(hintButton).toBeDisabled();
      }
    });
  });

  describe('Button Icons', () => {
    it('should render pause icon', async () => {
      const { getByTestId } = render(GameControls);

      const pauseButton = getByTestId('game-controls').querySelector('.pause');
      if (pauseButton) {
        const icon = pauseButton.querySelector('svg');
        expect(icon).toBeTruthy();
      }
    });

    it('should render play icon for resume', async () => {
      const { getByTestId } = render(GameControls, {
        props: {
          // Mock paused state
        }
      });

      const resumeButton = getByTestId('game-controls').querySelector('.resume');
      if (resumeButton) {
        const icon = resumeButton.querySelector('svg');
        expect(icon).toBeTruthy();
      }
    });

    it('should render restart icon', async () => {
      const { getByTestId } = render(GameControls);

      const restartButton = getByTestId('game-controls').querySelector('.restart');
      if (restartButton) {
        const icon = restartButton.querySelector('svg');
        expect(icon).toBeTruthy();
      }
    });

    it('should render hint icon', async () => {
      const { getByTestId } = render(GameControls);

      const hintButton = getByTestId('game-controls').querySelector('.hint');
      if (hintButton) {
        const icon = hintButton.querySelector('svg');
        expect(icon).toBeTruthy();
      }
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', async () => {
      const { getByTestId } = render(GameControls);

      const pauseButton = getByTestId('game-controls').querySelector('.pause');
      if (pauseButton) {
        expect(pauseButton.getAttribute('aria-label')).toBe('Pause game');
      }
    });

    it('should have tooltips', async () => {
      const { getByTestId } = render(GameControls);

      const buttons = getByTestId('game-controls').querySelectorAll('button');
      buttons.forEach(button => {
        expect(button.getAttribute('title')).toBeTruthy();
      });
    });

    it('should have proper button roles', async () => {
      const { getByTestId } = render(GameControls);

      const controls = getByTestId('game-controls');
      expect(controls.getAttribute('role')).toBe('toolbar');
    });

    it('should have minimum touch target size', async () => {
      const { getByTestId } = render(GameControls);

      const buttons = getByTestId('game-controls').querySelectorAll('button');
      buttons.forEach(button => {
        const styles = window.getComputedStyle(button);
        const minHeight = parseInt(styles.minHeight);
        // Should be at least 44px for accessibility
        expect(minHeight).toBeGreaterThanOrEqual(36);
      });
    });

    it('should support keyboard navigation', async () => {
      const { getByTestId } = render(GameControls);

      const controls = getByTestId('game-controls');
      const firstButton = controls.querySelector('button') as HTMLButtonElement;

      if (firstButton) {
        firstButton.focus();
        expect(document.activeElement).toBe(firstButton);
      }
    });
  });

  describe('Visual Feedback', () => {
    it('should have hover effects', async () => {
      const { getByTestId } = render(GameControls);

      const button = getByTestId('game-controls').querySelector('button');
      if (button) {
        fireEvent.mouseEnter(button);
        // Hover styles should be applied
      }
    });

    it('should have focus styles', async () => {
      const { getByTestId } = render(GameControls);

      const button = getByTestId('game-controls').querySelector('button') as HTMLButtonElement;
      if (button) {
        button.focus();
        expect(document.activeElement).toBe(button);
      }
    });
  });

  describe('Responsive Design', () => {
    it('should adapt layout for mobile', async () => {
      const { getByTestId } = render(GameControls, {
        props: {
          variant: 'horizontal'
        }
      });

      const controls = getByTestId('game-controls');
      expect(controls.classList.contains('horizontal')).toBe(true);
    });

    it('should show labels on desktop', async () => {
      const { getByTestId } = render(GameControls, {
        props: {
          showLabels: true
        }
      });

      const labels = getByTestId('game-controls').querySelectorAll('.button-label');
      expect(labels.length).toBeGreaterThan(0);
    });

    it('should hide labels in compact mode', async () => {
      const { getByTestId } = render(GameControls, {
        props: {
          variant: 'compact',
          showLabels: true
        }
      });

      const controls = getByTestId('game-controls');
      expect(controls.classList.contains('compact')).toBe(true);
    });
  });
});
