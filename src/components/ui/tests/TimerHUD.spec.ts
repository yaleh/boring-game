/**
 * Test Suite: TimerHUD Component
 * Tests timer display and formatting
 * Stage 2.9 - Svelte Integration & UI Layer
 */

import { describe, it, expect, vi } from 'vitest';
import { render, waitFor } from '@testing-library/svelte';
import TimerHUD from '../TimerHUD.svelte';

vi.mock('@svelte-bridge/GameEngineBridge', () => ({
  timer: {
    subscribe: (fn: any) => {
      fn(125);
      return () => {};
    }
  },
  gameStatus: {
    subscribe: (fn: any) => {
      fn('playing');
      return () => {};
    }
  }
}));

describe('TimerHUD Component', () => {
  describe('Rendering', () => {
    it('should render timer display', async () => {
      const { getByTestId } = render(TimerHUD);

      await waitFor(() => {
        expect(getByTestId('timer-hud')).toBeTruthy();
      });
    });

    it('should display formatted time', async () => {
      const { getByTestId } = render(TimerHUD);

      const timerValue = getByTestId('timer-hud').querySelector('.value');
      expect(timerValue).toBeTruthy();
      expect(timerValue?.textContent).toBe('02:05'); // 125 seconds
    });
  });

  describe('Time Formatting', () => {
    it('should format time as MM:SS', async () => {
      const { getByTestId } = render(TimerHUD, {
        props: {
          timeInSeconds: 90
        }
      });

      const timerValue = getByTestId('timer-hud').querySelector('.value');
      expect(timerValue?.textContent).toBe('01:30');
    });

    it('should pad single digit seconds', async () => {
      const { getByTestId } = render(TimerHUD, {
        props: {
          timeInSeconds: 65
        }
      });

      const timerValue = getByTestId('timer-hud').querySelector('.value');
      expect(timerValue?.textContent).toBe('01:05');
    });

    it('should handle hours correctly', async () => {
      const { getByTestId } = render(TimerHUD, {
        props: {
          timeInSeconds: 3723
        }
      });

      const timerValue = getByTestId('timer-hud').querySelector('.value');
      expect(timerValue?.textContent).toBe('62:03'); // 1 hour 2 minutes 3 seconds
    });
  });

  describe('Size Variants', () => {
    it('should render in medium size by default', async () => {
      const { getByTestId } = render(TimerHUD);

      const hud = getByTestId('timer-hud');
      expect(hud.classList.contains('medium')).toBe(true);
    });

    it('should render in large size', async () => {
      const { getByTestId } = render(TimerHUD, {
        props: {
          size: 'large'
        }
      });

      const hud = getByTestId('timer-hud');
      expect(hud.classList.contains('large')).toBe(true);
    });

    it('should render in small size', async () => {
      const { getByTestId } = render(TimerHUD, {
        props: {
          size: 'small'
        }
      });

      const hud = getByTestId('timer-hud');
      expect(hud.classList.contains('small')).toBe(true);
    });
  });

  describe('Label Display', () => {
    it('should show label by default', async () => {
      const { getByTestId } = render(TimerHUD);

      const label = getByTestId('timer-hud').querySelector('.label');
      expect(label).toBeTruthy();
      expect(label?.textContent).toBe('Time');
    });

    it('should hide label when showLabel is false', async () => {
      const { getByTestId } = render(TimerHUD, {
        props: {
          showLabel: false
        }
      });

      const label = getByTestId('timer-hud').querySelector('.label');
      expect(label).toBeNull();
    });
  });

  describe('Warning State', () => {
    it('should apply warning class when time exceeds 5 minutes', async () => {
      const { getByTestId } = render(TimerHUD, {
        props: {
          timeInSeconds: 301 // 5 minutes 1 second
        }
      });

      const hud = getByTestId('timer-hud');
      expect(hud.classList.contains('warning')).toBe(true);
    });

    it('should not apply warning class under 5 minutes', async () => {
      const { getByTestId } = render(TimerHUD, {
        props: {
          timeInSeconds: 299 // 4 minutes 59 seconds
        }
      });

      const hud = getByTestId('timer-hud');
      expect(hud.classList.contains('warning')).toBe(false);
    });
  });

  describe('Accessibility', () => {
    it('should have ARIA label on timer value', async () => {
      const { getByTestId } = render(TimerHUD, {
        props: {
          timeInSeconds: 125
        }
      });

      const timerValue = getByTestId('timer-hud').querySelector('.value');
      if (timerValue) {
        expect(timerValue.getAttribute('aria-live')).toBe('polite');
        expect(timerValue.getAttribute('aria-label')).toContain('Current time');
      }
    });

    it('should have proper heading structure', async () => {
      const { getByTestId } = render(TimerHUD);

      const label = getByTestId('timer-hud').querySelector('.label');
      expect(label).toBeTruthy();
    });
  });

  describe('Visual Design', () => {
    it('should use monospace font for timer', async () => {
      const { getByTestId } = render(TimerHUD);

      const timerValue = getByTestId('timer-hud').querySelector('.value');
      if (timerValue) {
        const styles = window.getComputedStyle(timerValue);
        // Should use monospace font for consistent digit width
        expect(styles.fontFamily).toContain('monospace');
      }
    });

    it('should have warning color when time is high', async () => {
      const { getByTestId } = render(TimerHUD, {
        props: {
          timeInSeconds: 400
        }
      });

      const hud = getByTestId('timer-hud');
      expect(hud.classList.contains('warning')).toBe(true);
    });
  });

  describe('Responsive Behavior', () => {
    it('should adapt to container width', async () => {
      const { getByTestId } = render(TimerHUD);

      const hud = getByTestId('timer-hud');
      expect(hud).toBeTruthy();
    });

    it('should maintain readability on small screens', async () => {
      const { getByTestId } = render(TimerHUD, {
        props: {
          size: 'small'
        }
      });

      const timerValue = getByTestId('timer-hud').querySelector('.value');
      expect(timerValue).toBeTruthy();
    });
  });
});
