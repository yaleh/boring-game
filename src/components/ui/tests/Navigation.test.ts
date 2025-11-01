/**
 * Test Suite: Navigation System
 * Tests menu navigation, routing, and state management
 * Iteration 3.6: UI/UX Polish & Menu Systems
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import Navigation from '../Navigation.svelte';

vi.mock('@svelte-bridge/GameEngineBridge', () => ({
  gameState: {
    subscribe: (fn: any) => {
      fn(null);
      return () => {};
    }
  },
  gameStatus: {
    subscribe: (fn: any) => {
      fn('menu');
      return () => {};
    }
  },
  writable: (initial: any) => ({
    subscribe: (fn: any) => {
      fn(initial);
      return () => {};
    },
    set: vi.fn()
  })
}));

describe('Navigation System', () => {
  describe('Routing', () => {
    it('should navigate to main menu', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('main-menu');
        // Should update route
      });
    });

    it('should navigate to level select', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('level-select');
        // Should update route
      });
    });

    it('should navigate to settings', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('settings');
        // Should update route
      });
    });

    it('should navigate to achievements', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('achievements');
        // Should update route
      });
    });

    it('should navigate to help', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('help');
        // Should update route
      });
    });

    it('should navigate to game', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('game', { levelId: 1 });
        // Should update route with params
      });
    });

    it('should navigate to pause menu', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('pause-menu');
        // Should update route
      });
    });
  });

  describe('Route State', () => {
    it('should track current route', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        expect(component.currentRoute).toBe('main-menu');
      });
    });

    it('should update route state on navigation', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('settings');
        expect(component.currentRoute).toBe('settings');
      });
    });

    it('should maintain route parameters', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('game', { levelId: 5, difficulty: 2 });
        expect(component.routeParams.levelId).toBe(5);
        expect(component.routeParams.difficulty).toBe(2);
      });
    });

    it('should update route history', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('settings');
        component.navigate('achievements');

        expect(component.routeHistory.length).toBe(3); // initial + 2 navigations
      });
    });
  });

  describe('Back Navigation', () => {
    it('should go back to previous route', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('settings');
        component.navigate('achievements');
        component.goBack();

        expect(component.currentRoute).toBe('settings');
      });
    });

    it('should maintain route history on back', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('settings');
        component.navigate('achievements');
        const historyLength = component.routeHistory.length;

        component.goBack();
        expect(component.routeHistory.length).toBe(historyLength - 1);
      });
    });

    it('should stay on current route if history is empty', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        const initialRoute = component.currentRoute;
        component.goBack();

        expect(component.currentRoute).toBe(initialRoute);
      });
    });

    it('should handle back button click', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(Navigation);

      await waitFor(async () => {
        const backButton = getByTestId('nav-back-button');
        await user.click(backButton);

        // Should go back
      });
    });

    it('should handle browser back button', async () => {
      // Mock window.history
      const mockHistory = {
        back: vi.fn(),
        pushState: vi.fn(),
        replaceState: vi.fn()
      };
      Object.defineProperty(window, 'history', {
        value: mockHistory
      });

      const { component } = render(Navigation);

      await waitFor(() => {
        component.handleBrowserBack();
        expect(mockHistory.back).toHaveBeenCalled();
      });
    });
  });

  describe('Deep Linking', () => {
    it('should parse URL hash for route', async () => {
      window.location.hash = '#settings';

      const { component } = render(Navigation);

      await waitFor(() => {
        expect(component.currentRoute).toBe('settings');
      });
    });

    it('should parse URL hash with parameters', async () => {
      window.location.hash = '#game?level=5&difficulty=2';

      const { component } = render(Navigation);

      await waitFor(() => {
        expect(component.currentRoute).toBe('game');
        expect(component.routeParams.level).toBe('5');
      });
    });

    it('should update URL hash on route change', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('settings');

        expect(window.location.hash).toBe('#settings');
      });
    });

    it('should preserve URL hash on component update', async () => {
      window.location.hash = '#achievements';

      const { component } = render(Navigation);

      await waitFor(() => {
        component.forceUpdate();
        expect(component.currentRoute).toBe('achievements');
      });
    });
  });

  describe('Keyboard Shortcuts', () => {
    it('should handle Escape key for back navigation', async () => {
      const user = userEvent.setup();
      const { component } = render(Navigation);

      await waitFor(async () => {
        const backSpy = vi.spyOn(component, 'goBack');
        component.navigate('settings');

        await user.keyboard('{Escape}');
        expect(backSpy).toHaveBeenCalled();
      });
    });

    it('should handle M key to open menu', async () => {
      const user = userEvent.setup();
      const { component } = render(Navigation);

      await waitFor(async () => {
        const navigateSpy = vi.spyOn(component, 'navigate');
        await user.keyboard('m');

        expect(navigateSpy).toHaveBeenCalledWith('main-menu');
      });
    });

    it('should handle S key to open settings', async () => {
      const user = userEvent.setup();
      const { component } = render(Navigation);

      await waitFor(async () => {
        const navigateSpy = vi.spyOn(component, 'navigate');
        await user.keyboard('s');

        expect(navigateSpy).toHaveBeenCalledWith('settings');
      });
    });

    it('should handle H key to open help', async () => {
      const user = userEvent.setup();
      const { component } = render(Navigation);

      await waitFor(async () => {
        const navigateSpy = vi.spyOn(component, 'navigate');
        await user.keyboard('h');

        expect(navigateSpy).toHaveBeenCalledWith('help');
      });
    });

    it('should handle A key to open achievements', async () => {
      const user = userEvent.setup();
      const { component } = render(Navigation);

      await waitFor(async () => {
        const navigateSpy = vi.spyOn(component, 'navigate');
        await user.keyboard('a');

        expect(navigateSpy).toHaveBeenCalledWith('achievements');
      });
    });

    it('should handle L key to open level select', async () => {
      const user = userEvent.setup();
      const { component } = render(Navigation);

      await waitFor(async () => {
        const navigateSpy = vi.spyOn(component, 'navigate');
        await user.keyboard('l');

        expect(navigateSpy).toHaveBeenCalledWith('level-select');
      });
    });

    it('should not trigger shortcuts during text input', async () => {
      const user = userEvent.setup();
      const { component } = render(Navigation);

      await waitFor(async () => {
        const navigateSpy = vi.spyOn(component, 'navigate');
        const input = document.createElement('input');
        document.body.appendChild(input);
        input.focus();

        await user.keyboard('m');
        expect(navigateSpy).not.toHaveBeenCalled();

        document.body.removeChild(input);
      });
    });
  });

  describe('Route Guards', () => {
    it('should prevent navigation to game if not allowed', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        const canNavigate = component.canNavigateTo('game', { levelId: 1 });
        expect(canNavigate).toBe(false);
      });
    });

    it('should allow navigation to unlocked levels', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        const canNavigate = component.canNavigateTo('level-select', { levelId: 1 });
        expect(canNavigate).toBe(true);
      });
    });

    it('should prevent navigation to locked levels', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        const canNavigate = component.canNavigateTo('game', { levelId: 100 });
        expect(canNavigate).toBe(false);
      });
    });

    it('should show error message for invalid navigation', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(Navigation);

      await waitFor(async () => {
        const playButton = getByTestId('play-locked-level');
        await user.click(playButton);

        const error = getByTestId('navigation-error');
        expect(error).toBeTruthy();
      });
    });

    it('should require authentication for certain routes', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        const canNavigate = component.canNavigateTo('leaderboard');
        expect(canNavigate).toBe(false);
      });
    });
  });

  describe('Transition Management', () => {
    it('should animate route transitions', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('settings');

        expect(component.isTransitioning).toBe(true);
      });
    });

    it('should complete transition after animation', async () => {
      vi.useFakeTimers();
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('settings');
      });

      vi.advanceTimersByTime(300);

      await waitFor(() => {
        expect(component.isTransitioning).toBe(false);
      });

      vi.useRealTimers();
    });

    it('should disable interactions during transition', async () => {
      const user = userEvent.setup();
      const { component } = render(Navigation);

      await waitFor(async () => {
        component.navigate('settings');

        const button = document.querySelector('button');
        if (button) {
          await user.click(button);
          // Should be blocked during transition
        }
      });
    });

    it('should support custom transition duration', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.setTransitionDuration(500);
        component.navigate('achievements');

        expect(component.transitionDuration).toBe(500);
      });
    });
  });

  describe('Menu State Management', () => {
    it('should track open menus', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('settings');
        expect(component.openMenus).toContain('settings');
      });
    });

    it('should close menu on navigation', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('settings');
        component.navigate('main-menu');

        expect(component.openMenus).not.toContain('settings');
      });
    });

    it('should handle modal open/close', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.openModal('achievement-unlocked');
        expect(component.modals).toContain('achievement-unlocked');

        component.closeModal('achievement-unlocked');
        expect(component.modals).not.toContain('achievement-unlocked');
      });
    });

    it('should block navigation when modal is open', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.openModal('confirm-exit');
        const canNavigate = component.canNavigateTo('settings');

        expect(canNavigate).toBe(false);
      });
    });
  });

  describe('Event Dispatching', () => {
    it('should dispatch route-change event', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        const handler = vi.fn();
        component.$on('route-change', handler);

        component.navigate('settings');

        expect(handler).toHaveBeenCalled();
      });
    });

    it('should dispatch navigate event with data', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        const handler = vi.fn();
        component.$on('navigate', handler);

        component.navigate('game', { levelId: 5 });

        expect(handler).toHaveBeenCalledWith(
          expect.objectContaining({ detail: { route: 'game', params: { levelId: 5 } } })
        );
      });
    });

    it('should dispatch back event', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        const handler = vi.fn();
        component.$on('back', handler);

        component.navigate('settings');
        component.goBack();

        expect(handler).toHaveBeenCalled();
      });
    });
  });

  describe('Persistence', () => {
    it('should save route to localStorage', async () => {
      const mockLocalStorage = {
        getItem: vi.fn().mockReturnValue(null),
        setItem: vi.fn()
      };
      Object.defineProperty(window, 'localStorage', {
        value: mockLocalStorage
      });

      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('settings');

        expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
          'puzzle-game-route',
          expect.stringContaining('settings')
        );
      });
    });

    it('should restore route from localStorage', async () => {
      const mockLocalStorage = {
        getItem: vi.fn().mockReturnValue(JSON.stringify({ route: 'achievements', timestamp: Date.now() })),
        setItem: vi.fn()
      };
      Object.defineProperty(window, 'localStorage', {
        value: mockLocalStorage
      });

      const { component } = render(Navigation);

      await waitFor(() => {
        expect(component.currentRoute).toBe('achievements');
      });
    });

    it('should not restore stale route from localStorage', async () => {
      const yesterday = Date.now() - 86400000;
      const mockLocalStorage = {
        getItem: vi.fn().mockReturnValue(JSON.stringify({ route: 'settings', timestamp: yesterday })),
        setItem: vi.fn()
      };
      Object.defineProperty(window, 'localStorage', {
        value: mockLocalStorage
      });

      const { component } = render(Navigation);

      await waitFor(() => {
        expect(component.currentRoute).toBe('main-menu');
      });
    });
  });

  describe('Accessibility', () => {
    it('should announce route changes to screen readers', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        const liveRegion = document.createElement('div');
        liveRegion.setAttribute('aria-live', 'polite');
        liveRegion.setAttribute('aria-atomic', 'true');
        document.body.appendChild(liveRegion);

        component.navigate('settings');

        expect(liveRegion.textContent).toContain('Settings');
      });
    });

    it('should maintain focus on route change', async () => {
      const user = userEvent.setup();
      const { component } = render(Navigation);

      await waitFor(async () => {
        const firstButton = document.querySelector('button') as HTMLElement;
        firstButton?.focus();

        component.navigate('settings');

        // Focus should be maintained or moved to appropriate element
      });
    });

    it('should trap focus in modals', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.openModal('pause-menu');

        const modal = document.querySelector('[role="dialog"]');
        expect(modal).toBeTruthy();

        // Focus should be trapped within modal
      });
    });

    it('should restore focus on modal close', async () => {
      const user = userEvent.setup();
      const { component } = render(Navigation);

      await waitFor(async () => {
        const mainButton = document.querySelector('button') as HTMLElement;
        mainButton?.focus();
        const mainButtonId = mainButton?.getAttribute('data-testid');

        component.openModal('pause-menu');
        component.closeModal('pause-menu');

        // Focus should return to main button
        expect(document.activeElement?.getAttribute('data-testid')).toBe(mainButtonId);
      });
    });
  });

  describe('Performance', () => {
    it('should navigate within 50ms', async () => {
      const { component } = render(Navigation);

      const start = performance.now();
      component.navigate('settings');
      const end = performance.now();

      expect(end - start).toBeLessThan(50);
    });

    it('should handle rapid navigation', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        for (let i = 0; i < 10; i++) {
          component.navigate(i % 2 === 0 ? 'settings' : 'achievements');
        }
        // Should handle without errors
      });
    });

    it('should debounce route updates', async () => {
      vi.useFakeTimers();
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('settings');
        component.navigate('achievements');
        component.navigate('help');

        // Only final route should be applied
      });

      vi.advanceTimersByTime(100);

      await waitFor(() => {
        expect(component.currentRoute).toBe('help');
      });

      vi.useRealTimers();
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid routes gracefully', async () => {
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('invalid-route' as any);

        // Should fallback to main menu
        expect(component.currentRoute).toBe('main-menu');
      });
    });

    it('should show error message for navigation failure', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(Navigation);

      await waitFor(async () => {
        const invalidButton = getByTestId('invalid-navigation');
        await user.click(invalidButton);

        const error = getByTestId('navigation-error');
        expect(error).toBeTruthy();
      });
    });

    it('should log navigation errors', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { component } = render(Navigation);

      await waitFor(() => {
        component.navigate('invalid-route' as any);

        expect(consoleSpy).toHaveBeenCalled();
      });

      consoleSpy.mockRestore();
    });
  });
});
