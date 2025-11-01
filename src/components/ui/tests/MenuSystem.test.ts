/**
 * Test Suite: MenuSystem Integration
 * Tests complete menu system integration and coordination
 * Iteration 3.6: UI/UX Polish & Menu Systems
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import MenuSystem from '../MenuSystem.svelte';

// Mock all menu components
vi.mock('../MainMenu.svelte', () => ({
  default: {
    render: () => ({ html: '<div data-testid="main-menu">Main Menu</div>' })
  }
}));

vi.mock('../PauseMenu.svelte', () => ({
  default: {
    render: () => ({ html: '<div data-testid="pause-menu">Pause Menu</div>' })
  }
}));

vi.mock('../SettingsMenu.svelte', () => ({
  default: {
    render: () => ({ html: '<div data-testid="settings-menu">Settings Menu</div>' })
  }
}));

vi.mock('../LevelSelect.svelte', () => ({
  default: {
    render: () => ({ html: '<div data-testid="level-select">Level Select</div>' })
  }
}));

vi.mock('../AchievementGallery.svelte', () => ({
  default: {
    render: () => ({ html: '<div data-testid="achievement-gallery">Achievement Gallery</div>' })
  }
}));

vi.mock('../HelpSystem.svelte', () => ({
  default: {
    render: () => ({ html: '<div data-testid="help-system">Help System</div>' })
  }
}));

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
  gameStats: {
    subscribe: (fn: any) => {
      fn({
        totalGames: 10,
        gamesWon: 5,
        bestScore: 5000
      });
      return () => {};
    }
  },
  settings: {
    subscribe: (fn: any) => {
      fn({
        audio: { master: 0.8, sfx: 0.7, music: 0.6 },
        visual: { theme: 'default', particleEffects: true, animations: true },
        accessibility: { highContrast: false, reducedMotion: false, screenReader: false }
      });
      return () => {};
    },
    update: vi.fn(),
    set: vi.fn()
  },
  writable: (initial: any) => ({
    subscribe: (fn: any) => {
      fn(initial);
      return () => {};
    }
  })
}));

describe('MenuSystem Integration', () => {
  describe('Menu Rendering', () => {
    it('should render main menu by default', async () => {
      const { getByTestId } = render(MenuSystem);

      await waitFor(() => {
        const mainMenu = getByTestId('main-menu');
        expect(mainMenu).toBeTruthy();
      });
    });

    it('should not render other menus initially', async () => {
      const { queryByTestId } = render(MenuSystem);

      await waitFor(() => {
        expect(queryByTestId('settings-menu')).toBeFalsy();
        expect(queryByTestId('level-select')).toBeFalsy();
        expect(queryByTestId('achievement-gallery')).toBeFalsy();
        expect(queryByTestId('help-system')).toBeFalsy();
      });
    });

    it('should switch to settings menu on request', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');

        const settingsMenu = getByTestId('settings-menu');
        expect(settingsMenu).toBeTruthy();
      });
    });

    it('should switch to level select on request', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('level-select');

        const levelSelect = getByTestId('level-select');
        expect(levelSelect).toBeTruthy();
      });
    });

    it('should switch to achievement gallery on request', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('achievements');

        const achievementGallery = getByTestId('achievement-gallery');
        expect(achievementGallery).toBeTruthy();
      });
    });

    it('should switch to help system on request', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('help');

        const helpSystem = getByTestId('help-system');
        expect(helpSystem).toBeTruthy();
      });
    });

    it('should show pause menu during gameplay', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.setGameStatus('playing');
        component.showPauseMenu();

        const pauseMenu = getByTestId('pause-menu');
        expect(pauseMenu).toBeTruthy();
      });
    });
  });

  describe('Menu Coordination', () => {
    it('should hide current menu when switching', async () => {
      const { getByTestId, queryByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
        let settingsMenu = getByTestId('settings-menu');
        expect(settingsMenu).toBeTruthy();

        component.showMenu('achievements');
        settingsMenu = queryByTestId('settings-menu');
        expect(settingsMenu).toBeFalsy();
      });
    });

    it('should preserve menu history', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
        component.showMenu('achievements');
        component.showMenu('help');

        expect(component.menuHistory).toEqual(['settings', 'achievements', 'help']);
      });
    });

    it('should go back to previous menu', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
        component.showMenu('achievements');
        component.goBack();

        const settingsMenu = getByTestId('settings-menu');
        expect(settingsMenu).toBeTruthy();
      });
    });

    it('should return to main menu from any submenu', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
        component.showMenu('achievements');
        component.goToMainMenu();

        const mainMenu = getByTestId('main-menu');
        expect(mainMenu).toBeTruthy();
      });
    });

    it('should clear menu stack on return to main menu', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
        component.showMenu('achievements');
        component.showMenu('help');
        component.goToMainMenu();

        expect(component.menuHistory).toEqual([]);
      });
    });
  });

  describe('Game State Integration', () => {
    it('should show main menu when game status is menu', async () => {
      const { getByTestId } = render(MenuSystem);

      await waitFor(() => {
        const mainMenu = getByTestId('main-menu');
        expect(mainMenu).toBeTruthy();
      });
    });

    it('should hide all menus when game starts', async () => {
      const { queryByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
        component.setGameStatus('playing');

        expect(queryByTestId('settings-menu')).toBeFalsy();
        expect(queryByTestId('main-menu')).toBeFalsy();
      });
    });

    it('should show pause menu when game is paused', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.setGameStatus('playing');
        component.setGameStatus('paused');

        const pauseMenu = getByTestId('pause-menu');
        expect(pauseMenu).toBeTruthy();
      });
    });

    it('should show game over screen when game ends', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.setGameStatus('playing');
        component.setGameStatus('won');

        const gameOverScreen = getByTestId('game-over-screen');
        expect(gameOverScreen).toBeTruthy();
      });
    });

    it('should return to main menu after game completion', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.setGameStatus('playing');
        component.setGameStatus('won');
        component.returnToMenu();

        const mainMenu = getByTestId('main-menu');
        expect(mainMenu).toBeTruthy();
      });
    });
  });

  describe('Event Handling', () => {
    it('should handle menu back events', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        const backHandler = vi.fn();
        component.$on('back', backHandler);

        component.showMenu('settings');
        component.showMenu('achievements');
        component.goBack();

        expect(backHandler).toHaveBeenCalled();
      });
    });

    it('should handle level selection', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        const levelHandler = vi.fn();
        component.$on('level-selected', levelHandler);

        component.handleLevelSelection({ id: 5, name: 'Level 5' });

        expect(levelHandler).toHaveBeenCalledWith(
          expect.objectContaining({ detail: { id: 5, name: 'Level 5' } })
        );
      });
    });

    it('should handle settings changes', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        const settingsHandler = vi.fn();
        component.$on('settings-changed', settingsHandler);

        component.handleSettingsChange({ audio: { master: 0.5 } });

        expect(settingsHandler).toHaveBeenCalledWith(
          expect.objectContaining({ detail: { audio: { master: 0.5 } } })
        );
      });
    });

    it('should handle game start', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        const startHandler = vi.fn();
        component.$on('game-start', startHandler);

        component.startGame({ levelId: 1 });

        expect(startHandler).toHaveBeenCalledWith(
          expect.objectContaining({ detail: { levelId: 1 } })
        );
      });
    });

    it('should handle resume game', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        const resumeHandler = vi.fn();
        component.$on('resume', resumeHandler);

        component.resumeGame();

        expect(resumeHandler).toHaveBeenCalled();
      });
    });

    it('should handle restart game', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        const restartHandler = vi.fn();
        component.$on('restart', restartHandler);

        component.restartGame();

        expect(restartHandler).toHaveBeenCalled();
      });
    });
  });

  describe('Settings Management', () => {
    it('should pass settings to settings menu', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');

        const currentSettings = component.getCurrentSettings();
        expect(currentSettings.audio.master).toBe(0.8);
      });
    });

    it('should update settings from settings menu', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
        component.updateSettings({ visual: { theme: 'dark' } });

        const updatedSettings = component.getCurrentSettings();
        expect(updatedSettings.visual.theme).toBe('dark');
      });
    });

    it('should persist settings across menu switches', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
        component.updateSettings({ audio: { master: 0.9 } });
        component.showMenu('achievements');
        component.showMenu('settings');

        const settings = component.getCurrentSettings();
        expect(settings.audio.master).toBe(0.9);
      });
    });

    it('should reset settings to defaults', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
        component.updateSettings({ audio: { master: 0.5 } });
        component.resetSettings();

        const settings = component.getCurrentSettings();
        expect(settings.audio.master).toBe(0.8); // Default value
      });
    });
  });

  describe('Animation & Transitions', () => {
    it('should animate menu transitions', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');

        expect(component.isTransitioning).toBe(true);
      });
    });

    it('should complete transition animation', async () => {
      vi.useFakeTimers();
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
      });

      vi.advanceTimersByTime(300);

      await waitFor(() => {
        expect(component.isTransitioning).toBe(false);
      });

      vi.useRealTimers();
    });

    it('should respect reduced motion setting', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.updateSettings({ accessibility: { reducedMotion: true } });
        component.showMenu('settings');

        // Should skip animations
        expect(component.isTransitioning).toBe(false);
      });
    });

    it('should support custom transition duration', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.setTransitionDuration(500);
        component.showMenu('settings');

        expect(component.transitionDuration).toBe(500);
      });
    });
  });

  describe('Accessibility Integration', () => {
    it('should manage focus correctly on menu switch', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(MenuSystem);

      await waitFor(async () => {
        const settingsButton = getByTestId('main-menu').querySelector('[aria-label="Open settings"]');
        if (settingsButton) {
          await user.click(settingsButton);

          // Focus should move to settings menu
        }
      });
    });

    it('should announce menu changes to screen readers', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        const liveRegion = document.createElement('div');
        liveRegion.setAttribute('aria-live', 'polite');
        liveRegion.setAttribute('data-testid', 'menu-announcer');
        document.body.appendChild(liveRegion);

        component.showMenu('settings');

        expect(liveRegion.textContent).toContain('Settings');
      });
    });

    it('should trap focus in modal menus', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings', { modal: true });

        const modal = document.querySelector('[role="dialog"]');
        expect(modal).toBeTruthy();

        // Focus should be trapped within modal
      });
    });

    it('should restore focus when closing modal', async () => {
      const user = userEvent.setup();
      const { component } = render(MenuSystem);

      await waitFor(async () => {
        const mainButton = document.querySelector('button') as HTMLElement;
        mainButton?.focus();

        component.showMenu('settings', { modal: true });
        component.closeMenu();

        // Focus should return to main menu
      });
    });

    it('should support keyboard navigation', async () => {
      const user = userEvent.setup();
      const { component } = render(MenuSystem);

      await waitFor(async () => {
        const keyHandler = vi.fn();
        component.$on('keydown', keyHandler);

        await user.keyboard('{Tab}');
        expect(keyHandler).toHaveBeenCalled();
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle missing menu component gracefully', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        // Should not throw error for unknown menu
        component.showMenu('non-existent-menu' as any);

        // Should fall back to main menu
        expect(component.currentMenu).toBe('main-menu');
      });
    });

    it('should show error message on menu load failure', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.simulateMenuError('settings');

        const error = getByTestId('menu-error');
        expect(error).toBeTruthy();
      });
    });

    it('should allow retry on error', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(async () => {
        component.simulateMenuError('settings');
        const retryButton = getByTestId('menu-error-retry');
        if (retryButton) {
          retryButton.click();

          // Should attempt to reload menu
        }
      });
    });

    it('should log errors for debugging', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('non-existent-menu' as any);

        expect(consoleSpy).toHaveBeenCalled();
      });

      consoleSpy.mockRestore();
    });
  });

  describe('Performance', () => {
    it('should render menus efficiently', async () => {
      const start = performance.now();
      const { component } = render(MenuSystem);

      await waitFor(() => {
        for (let i = 0; i < 5; i++) {
          component.showMenu('settings');
          component.showMenu('achievements');
        }
      });

      const end = performance.now();
      expect(end - start).toBeLessThan(100);
    });

    it('should lazy load menu components', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        // Only main menu should be loaded initially
        expect(component.loadedMenus).toEqual(['main-menu']);

        // Other menus should load on demand
        component.showMenu('settings');
        expect(component.loadedMenus).toContain('settings');
      });
    });

    it('should unmount unused menus', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
        component.showMenu('achievements');

        // Settings menu should be unmounted
        expect(component.mountedMenus).not.toContain('settings');
      });
    });

    it('should handle memory cleanup on unmount', async () => {
      const { component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
        component.showMenu('achievements');

        component.$destroy();

        // All menus should be cleaned up
        expect(component.loadedMenus).toEqual([]);
      });
    });
  });

  describe('Configuration', () => {
    it('should accept custom menu configuration', async () => {
      const { component } = render(MenuSystem, {
        props: {
          config: {
            enableAnimations: false,
            defaultMenu: 'level-select',
            autoCloseDelay: 5000
          }
        }
      });

      await waitFor(() => {
        expect(component.config.enableAnimations).toBe(false);
        expect(component.config.defaultMenu).toBe('level-select');
        expect(component.config.autoCloseDelay).toBe(5000);
      });
    });

    it('should use custom default menu', async () => {
      const { getByTestId } = render(MenuSystem, {
        props: {
          config: {
            defaultMenu: 'level-select'
          }
        }
      });

      await waitFor(() => {
        const levelSelect = getByTestId('level-select');
        expect(levelSelect).toBeTruthy();
      });
    });

    it('should respect enableAnimations config', async () => {
      const { component } = render(MenuSystem, {
        props: {
          config: {
            enableAnimations: false
          }
        }
      });

      await waitFor(() => {
        component.showMenu('settings');

        expect(component.isTransitioning).toBe(false);
      });
    });
  });

  describe('Theme Integration', () => {
    it('should apply theme to active menu', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.updateSettings({ visual: { theme: 'dark' } });
        component.showMenu('settings');

        const menu = getByTestId('settings-menu');
        expect(menu.classList.contains('theme-dark')).toBe(true);
      });
    });

    it('should support high contrast mode', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.updateSettings({ accessibility: { highContrast: true } });
        component.showMenu('settings');

        const menu = getByTestId('settings-menu');
        expect(menu.classList.contains('high-contrast')).toBe(true);
      });
    });

    it('should update theme dynamically', async () => {
      const { getByTestId, component } = render(MenuSystem);

      await waitFor(() => {
        component.showMenu('settings');
        component.updateSettings({ visual: { theme: 'dark' } });

        const menu = getByTestId('settings-menu');
        expect(menu.classList.contains('theme-dark')).toBe(true);
      });
    });
  });
});
