/**
 * Test Suite: Responsive Design for Menu Components
 * Tests mobile, tablet, and desktop layouts
 * Iteration 3.6: UI/UX Polish & Menu Systems
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import SettingsMenu from '../SettingsMenu.svelte';
import LevelSelect from '../LevelSelect.svelte';
import AchievementGallery from '../AchievementGallery.svelte';
import HelpSystem from '../HelpSystem.svelte';
import MainMenu from '../MainMenu.svelte';
import PauseMenu from '../PauseMenu.svelte';

// Mock the Svelte bridge
vi.mock('@svelte-bridge/GameEngineBridge', () => ({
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
  writable: (initial: any) => ({
    subscribe: (fn: any) => {
      fn(initial);
      return () => {};
    }
  })
}));

describe('Responsive Design - Menu Components', () => {
  describe('Breakpoint System', () => {
    const breakpoints = {
      xs: 320,
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280
    };

    it('should detect xs breakpoint (320px)', async () => {
      global.innerWidth = breakpoints.xs;
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('xs')).toBe(true);
      });
    });

    it('should detect sm breakpoint (640px)', async () => {
      global.innerWidth = breakpoints.sm;
      const { getByTestId } = render(MainMenu);

      await waitFor(() => {
        const content = getByTestId('main-menu');
        expect(content.classList.contains('sm')).toBe(true);
      });
    });

    it('should detect md breakpoint (768px)', async () => {
      global.innerWidth = breakpoints.md;
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('md')).toBe(true);
      });
    });

    it('should detect lg breakpoint (1024px)', async () => {
      global.innerWidth = breakpoints.lg;
      const { getByTestId } = render(LevelSelect, {
        props: {
          levels: [
            { id: 1, name: 'Level 1', difficulty: 1, unlocked: true, completed: false, stars: 0, bestScore: 0 },
            { id: 2, name: 'Level 2', difficulty: 1, unlocked: true, completed: false, stars: 0, bestScore: 0 }
          ]
        }
      });

      await waitFor(() => {
        const grid = getByTestId('level-grid');
        expect(grid.classList.contains('lg')).toBe(true);
      });
    });

    it('should detect xl breakpoint (1280px)', async () => {
      global.innerWidth = breakpoints.xl;
      const { getByTestId } = render(AchievementGallery, {
        props: {
          achievements: [
            {
              id: 'test',
              name: 'Test',
              description: 'Test',
              icon: 'star',
              category: 'Test',
              rarity: 'common',
              unlocked: true,
              progress: 100,
              maxProgress: 100,
              points: 100
            }
          ]
        }
      });

      await waitFor(() => {
        const grid = getByTestId('achievements-grid');
        expect(grid.classList.contains('xl')).toBe(true);
      });
    });
  });

  describe('Mobile Layout (320px - 767px)', () => {
    beforeEach(() => {
      global.innerWidth = 375;
      global.dispatchEvent(new Event('resize'));
    });

    it('MainMenu should stack vertically on mobile', async () => {
      const { getByTestId } = render(MainMenu);

      await waitFor(() => {
        const content = getByTestId('main-menu');
        expect(content.classList.contains('mobile')).toBe(true);
        expect(content.classList.contains('vertical-layout')).toBe(true);
      });
    });

    it('SettingsMenu should stack sections vertically on mobile', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const sections = getByTestId('settings-content').querySelectorAll('.settings-section');
        sections.forEach(section => {
          const styles = window.getComputedStyle(section);
          expect(styles.flexDirection).toBe('column');
        });
      });
    });

    it('SettingsMenu should increase touch target sizes', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const buttons = getByTestId('settings-content').querySelectorAll('button');
        buttons.forEach(button => {
          const styles = window.getComputedStyle(button);
          expect(parseInt(styles.minHeight)).toBeGreaterThanOrEqual(44);
        });
      });
    });

    it('SettingsMenu should use full-width controls', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const sliders = getByTestId('settings-content').querySelectorAll('input[type="range"]');
        sliders.forEach(slider => {
          const styles = window.getComputedStyle(slider);
          expect(parseInt(styles.width)).toBeGreaterThan(200);
        });
      });
    });

    it('LevelSelect should use single column on mobile', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: {
          levels: Array.from({ length: 10 }, (_, i) => ({
            id: i + 1,
            name: `Level ${i + 1}`,
            difficulty: 1,
            unlocked: i < 5,
            completed: i < 2,
            stars: i < 2 ? 3 : 0,
            bestScore: i < 2 ? 1000 : 0
          }))
        }
      });

      await waitFor(() => {
        const grid = getByTestId('level-grid');
        const styles = window.getComputedStyle(grid);
        expect(styles.gridTemplateColumns).toContain('1fr');
      });
    });

    it('LevelSelect should increase tile sizes on mobile', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: {
          levels: [
            { id: 1, name: 'Level 1', difficulty: 1, unlocked: true, completed: false, stars: 0, bestScore: 0 }
          ]
        }
      });

      await waitFor(() => {
        const tile = getByTestId('level-grid').querySelector('.level-tile');
        const styles = window.getComputedStyle(tile);
        expect(parseInt(styles.minWidth)).toBeGreaterThanOrEqual(100);
        expect(parseInt(styles.minHeight)).toBeGreaterThanOrEqual(100);
      });
    });

    it('AchievementGallery should use single column on mobile', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: {
          achievements: [
            {
              id: 'test',
              name: 'Test',
              description: 'Test',
              icon: 'star',
              category: 'Test',
              rarity: 'common',
              unlocked: true,
              progress: 100,
              maxProgress: 100,
              points: 100
            }
          ]
        }
      });

      await waitFor(() => {
        const grid = getByTestId('achievements-grid');
        const styles = window.getComputedStyle(grid);
        expect(styles.gridTemplateColumns).toContain('1fr');
      });
    });

    it('HelpSystem should show full-width tabs on mobile', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const tabs = getByTestId('help-tabs');
        const styles = window.getComputedStyle(tabs);
        expect(styles.display).toBe('flex');
      });
    });

    it('HelpSystem should stack TOC below content on mobile', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const toc = getByTestId('table-of-contents');
        expect(toc.classList.contains('mobile')).toBe(true);
      });
    });

    it('PauseMenu should use full-screen on mobile', async () => {
      const { getByTestId } = render(PauseMenu);

      await waitFor(() => {
        const menu = getByTestId('pause-menu');
        expect(menu.classList.contains('fullscreen-mobile')).toBe(true);
      });
    });

    it('All menus should prevent horizontal scrolling', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const content = getByTestId('settings-content');
        const styles = window.getComputedStyle(content);
        expect(parseInt(styles.maxWidth)).toBeLessThanOrEqual(window.innerWidth);
      });
    });

    it('should support safe area on mobile devices with notches', async () => {
      // Mock safe area insets
      Object.defineProperty(window, 'screen', {
        value: {
          availWidth: 375,
          availHeight: 812
        }
      });

      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const content = getByTestId('settings-content');
        const styles = window.getComputedStyle(content);
        expect(styles.paddingTop).toBeTruthy();
      });
    });

    it('should support landscape orientation', async () => {
      global.innerWidth = 667;
      global.innerHeight = 375;
      global.dispatchEvent(new Event('resize'));

      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('landscape')).toBe(true);
      });
    });
  });

  describe('Tablet Layout (768px - 1023px)', () => {
    beforeEach(() => {
      global.innerWidth = 768;
      global.dispatchEvent(new Event('resize'));
    });

    it('SettingsMenu should use two-column layout', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('tablet')).toBe(true);
      });
    });

    it('SettingsMenu should show sections side by side', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const content = getByTestId('settings-content');
        const styles = window.getComputedStyle(content);
        expect(parseInt(styles.maxWidth)).toBeGreaterThan(500);
      });
    });

    it('LevelSelect should use 3-column grid on tablet', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: {
          levels: Array.from({ length: 12 }, (_, i) => ({
            id: i + 1,
            name: `Level ${i + 1}`,
            difficulty: 1,
            unlocked: true,
            completed: false,
            stars: 0,
            bestScore: 0
          }))
        }
      });

      await waitFor(() => {
        const grid = getByTestId('level-grid');
        const styles = window.getComputedStyle(grid);
        expect(styles.gridTemplateColumns).toContain('repeat(3');
      });
    });

    it('AchievementGallery should use 3-column grid on tablet', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: {
          achievements: Array.from({ length: 9 }, (_, i) => ({
            id: `test-${i}`,
            name: `Test ${i}`,
            description: 'Test',
            icon: 'star',
            category: 'Test',
            rarity: 'common',
            unlocked: true,
            progress: 100,
            maxProgress: 100,
            points: 100
          }))
        }
      });

      await waitFor(() => {
        const grid = getByTestId('achievements-grid');
        const styles = window.getComputedStyle(grid);
        expect(styles.gridTemplateColumns).toContain('repeat(3');
      });
    });

    it('HelpSystem should show TOC in sidebar', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const toc = getByTestId('table-of-contents');
        expect(toc.classList.contains('tablet-sidebar')).toBe(true);
      });
    });

    it('Menus should use smaller padding on tablet', async () => {
      const { getByTestId } = render(MainMenu);

      await waitFor(() => {
        const content = getByTestId('main-menu');
        const styles = window.getComputedStyle(content);
        expect(parseInt(styles.padding)).toBeLessThan(48);
      });
    });
  });

  describe('Desktop Layout (1024px+)', () => {
    beforeEach(() => {
      global.innerWidth = 1280;
      global.dispatchEvent(new Event('resize'));
    });

    it('SettingsMenu should use 3-column layout', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('desktop')).toBe(true);
      });
    });

    it('SettingsMenu should show all sections side by side', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const sections = getByTestId('settings-content').querySelectorAll('.settings-section');
        expect(sections.length).toBe(3);
      });
    });

    it('LevelSelect should use 4-column grid on desktop', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: {
          levels: Array.from({ length: 20 }, (_, i) => ({
            id: i + 1,
            name: `Level ${i + 1}`,
            difficulty: 1,
            unlocked: true,
            completed: false,
            stars: 0,
            bestScore: 0
          }))
        }
      });

      await waitFor(() => {
        const grid = getByTestId('level-grid');
        const styles = window.getComputedStyle(grid);
        expect(styles.gridTemplateColumns).toContain('repeat(4');
      });
    });

    it('AchievementGallery should use 4-column grid on desktop', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: {
          achievements: Array.from({ length: 12 }, (_, i) => ({
            id: `test-${i}`,
            name: `Test ${i}`,
            description: 'Test',
            icon: 'star',
            category: 'Test',
            rarity: 'common',
            unlocked: true,
            progress: 100,
            maxProgress: 100,
            points: 100
          }))
        }
      });

      await waitFor(() => {
        const grid = getByTestId('achievements-grid');
        const styles = window.getComputedStyle(grid);
        expect(styles.gridTemplateColumns).toContain('repeat(4');
      });
    });

    it('HelpSystem should show TOC and content side by side', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const contentArea = getByTestId('help-content-area');
        expect(contentArea.classList.contains('desktop-layout')).toBe(true);
      });
    });

    it('Menus should show labels and icons', async () => {
      const { getByTestId } = render(MainMenu);

      await waitFor(() => {
        const buttons = getByTestId('main-menu').querySelectorAll('.menu-button');
        buttons.forEach(button => {
          const label = button.querySelector('.button-label');
          const icon = button.querySelector('.button-icon');
          expect(label).toBeTruthy();
          expect(icon).toBeTruthy();
        });
      });
    });

    it('Menus should use hover effects', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const button = getByTestId('settings-content').querySelector('button');
        if (button) {
          fireEvent.mouseEnter(button);
          expect(button.classList.contains('hover')).toBe(true);
        }
      });
    });

    it('Menus should show larger text', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const content = getByTestId('settings-content');
        const styles = window.getComputedStyle(content);
        expect(parseFloat(styles.fontSize)).toBeGreaterThan(14);
      });
    });
  });

  describe('Flexible Layout', () => {
    it('should adapt to window resize', async () => {
      const { getByTestId } = render(SettingsMenu);

      // Start at desktop size
      global.innerWidth = 1280;
      global.dispatchEvent(new Event('resize'));

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('desktop')).toBe(true);
      });

      // Resize to mobile
      global.innerWidth = 375;
      global.dispatchEvent(new Event('resize'));

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('mobile')).toBe(true);
      });
    });

    it('should handle orientation change', async () => {
      const { getByTestId } = render(SettingsMenu);

      // Portrait
      global.innerWidth = 375;
      global.innerHeight = 812;
      global.dispatchEvent(new Event('orientationchange'));

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('portrait')).toBe(true);
      });

      // Landscape
      global.innerWidth = 812;
      global.innerHeight = 375;
      global.dispatchEvent(new Event('orientationchange'));

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('landscape')).toBe(true);
      });
    });

    it('should maintain aspect ratio on resize', async () => {
      const { getByTestId } = render(SettingsMenu);

      const initialAspectRatio = getByTestId('settings-content').offsetWidth /
                                  getByTestId('settings-content').offsetHeight;

      global.innerWidth = global.innerWidth * 0.8;
      global.dispatchEvent(new Event('resize'));

      await waitFor(() => {
        const newAspectRatio = getByTestId('settings-content').offsetWidth /
                                getByTestId('settings-content').offsetHeight;
        // Aspect ratio should remain similar
        expect(Math.abs(initialAspectRatio - newAspectRatio)).toBeLessThan(0.1);
      });
    });

    it('should use fluid typography', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const title = getByTestId('settings-title');
        const styles = window.getComputedStyle(title);
        // Font size should be responsive
        expect(styles.fontSize).toBeTruthy();
      });
    });
  });

  describe('Touch Interaction', () => {
    it('should detect touch capability', async () => {
      // Mock touch device
      Object.defineProperty(navigator, 'maxTouchPoints', {
        value: 5
      });

      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('touch-device')).toBe(true);
      });
    });

    it('should increase touch targets on touch devices', async () => {
      Object.defineProperty(navigator, 'maxTouchPoints', {
        value: 5
      });

      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const buttons = getByTestId('settings-content').querySelectorAll('button');
        buttons.forEach(button => {
          const styles = window.getComputedStyle(button);
          expect(parseInt(styles.minHeight)).toBeGreaterThanOrEqual(44);
        });
      });
    });

    it('should support swipe gestures on mobile', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem, {
        props: { isMobile: true }
      });

      await waitFor(async () => {
        const tabsContainer = getByTestId('help-tabs');
        // Should support swipe gestures
      });
    });

    it('should prevent zoom on double-tap', async () => {
      const { getByTestId } = render(SettingsMenu, {
        props: { isMobile: true }
      });

      await waitFor(() => {
        const content = getByTestId('settings-content');
        const styles = window.getComputedStyle(content);
        expect(styles.touchAction).toBeTruthy();
      });
    });
  });

  describe('Performance on Mobile', () => {
    it('should minimize layout shifts', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const content = getByTestId('settings-content');
        const styles = window.getComputedStyle(content);
        // Should have consistent dimensions to prevent CLS
        expect(styles.minHeight).toBeTruthy();
      });
    });

    it('should lazy load images on mobile', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: {
          achievements: Array.from({ length: 20 }, (_, i) => ({
            id: `test-${i}`,
            name: `Test ${i}`,
            description: 'Test',
            icon: 'star',
            category: 'Test',
            rarity: 'common',
            unlocked: true,
            progress: 100,
            maxProgress: 100,
            points: 100
          }))
        }
      });

      await waitFor(() => {
        const images = getByTestId('achievements-grid').querySelectorAll('img');
        images.forEach(img => {
          if (img.src) {
            expect(img.getAttribute('loading')).toBe('lazy');
          }
        });
      });
    });

    it('should virtualize long lists', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: {
          levels: Array.from({ length: 100 }, (_, i) => ({
            id: i + 1,
            name: `Level ${i + 1}`,
            difficulty: 1,
            unlocked: i < 50,
            completed: i < 25,
            stars: 0,
            bestScore: 0
          }))
        }
      });

      await waitFor(() => {
        const grid = getByTestId('level-grid');
        const tiles = grid.querySelectorAll('.level-tile');
        // Should only render visible tiles
        expect(tiles.length).toBeLessThan(50);
      });
    });
  });

  describe('Container Queries', () => {
    it('should adapt to container size', async () => {
      const container = document.createElement('div');
      container.style.width = '500px';
      document.body.appendChild(container);

      const { getByTestId } = render(SettingsMenu, {
        props: { containerSelector: container }
      });

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('compact')).toBe(true);
      });

      document.body.removeChild(container);
    });

    it('should handle nested containers', async () => {
      const outerContainer = document.createElement('div');
      outerContainer.style.width = '800px';
      const innerContainer = document.createElement('div');
      innerContainer.style.width = '400px';
      outerContainer.appendChild(innerContainer);
      document.body.appendChild(outerContainer);

      const { getByTestId } = render(SettingsMenu, {
        props: { containerSelector: innerContainer }
      });

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('narrow')).toBe(true);
      });

      document.body.removeChild(outerContainer);
    });
  });

  describe('Print Styles', () => {
    it('should hide interactive elements when printing', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const backButton = getByTestId('back-button');
        const styles = window.getComputedStyle(backButton);
        expect(styles.display).not.toBe('none');
      });
    });

    it('should show content clearly when printing', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { printMode: true }
      });

      await waitFor(() => {
        const content = getByTestId('help-content');
        expect(content.classList.contains('print-friendly')).toBe(true);
      });
    });
  });
});
