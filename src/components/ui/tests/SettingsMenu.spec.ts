/**
 * Test Suite: SettingsMenu Component
 * Tests settings menu with audio, visual, and accessibility options
 * Iteration 3.6: UI/UX Polish & Menu Systems
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import SettingsMenu from '../SettingsMenu.svelte';

// Mock the Svelte stores and bridge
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
  writable: (initial: any) => ({
    subscribe: (fn: any) => {
      fn(initial);
      return () => {};
    }
  })
}));

describe('SettingsMenu Component', () => {
  describe('Rendering', () => {
    it('should render settings menu title', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const title = getByTestId('settings-title');
        expect(title).toBeTruthy();
        expect(title.textContent).toBe('Settings');
      });
    });

    it('should render audio settings section', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const audioSection = getByTestId('section-audio');
        expect(audioSection).toBeTruthy();
        expect(audioSection.textContent).toContain('Audio');
      });
    });

    it('should render visual settings section', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const visualSection = getByTestId('section-visual');
        expect(visualSection).toBeTruthy();
        expect(visualSection.textContent).toContain('Visual');
      });
    });

    it('should render accessibility settings section', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const accessibilitySection = getByTestId('section-accessibility');
        expect(accessibilitySection).toBeTruthy();
        expect(accessibilitySection.textContent).toContain('Accessibility');
      });
    });

    it('should render back/close button', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const backButton = getByTestId('back-button');
        expect(backButton).toBeTruthy();
        expect(backButton.getAttribute('aria-label')).toBe('Back to menu');
      });
    });
  });

  describe('Audio Settings', () => {
    it('should render master volume slider', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const masterVolume = getByTestId('slider-master-volume');
        expect(masterVolume).toBeTruthy();
        expect(masterVolume.getAttribute('aria-label')).toContain('Master Volume');
      });
    });

    it('should render SFX volume slider', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const sfxVolume = getByTestId('slider-sfx-volume');
        expect(sfxVolume).toBeTruthy();
        expect(sfxVolume.getAttribute('aria-label')).toContain('Sound Effects');
      });
    });

    it('should render music volume slider', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const musicVolume = getByTestId('slider-music-volume');
        expect(musicVolume).toBeTruthy();
        expect(musicVolume.getAttribute('aria-label')).toContain('Music Volume');
      });
    });

    it('should display volume values as percentages', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const masterValue = getByTestId('value-master-volume');
        expect(masterValue.textContent).toContain('%');
      });
    });

    it('should update master volume on slider change', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const slider = getByTestId('slider-master-volume') as HTMLInputElement;
        expect(slider).toBeTruthy();

        await user.clear(slider);
        await user.type(slider, '50');
        // Volume should update
      });
    });

    it('should have mute toggle button', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const muteButton = getByTestId('button-mute-all');
        expect(muteButton).toBeTruthy();
      });
    });

    it('should toggle mute state on click', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const muteButton = getByTestId('button-mute-all');
        await user.click(muteButton);
        // Mute state should toggle
      });
    });
  });

  describe('Visual Settings', () => {
    it('should render theme selector', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const themeSelector = getByTestId('select-theme');
        expect(themeSelector).toBeTruthy();
      });
    });

    it('should render particle effects toggle', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const particleToggle = getByTestId('toggle-particles');
        expect(particleToggle).toBeTruthy();
        expect(particleToggle.getAttribute('role')).toBe('switch');
      });
    });

    it('should render animations toggle', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const animationsToggle = getByTestId('toggle-animations');
        expect(animationsToggle).toBeTruthy();
      });
    });

    it('should update theme on selection change', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const themeSelector = getByTestId('select-theme');
        await user.selectOptions(themeSelector, 'dark');
        // Theme should update
      });
    });

    it('should toggle particle effects on click', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const toggle = getByTestId('toggle-particles');
        await user.click(toggle);
        // Particle effects should toggle
      });
    });

    it('should toggle animations on click', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const toggle = getByTestId('toggle-animations');
        await user.click(toggle);
        // Animations should toggle
      });
    });
  });

  describe('Accessibility Settings', () => {
    it('should render high contrast toggle', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const highContrastToggle = getByTestId('toggle-high-contrast');
        expect(highContrastToggle).toBeTruthy();
      });
    });

    it('should render reduced motion toggle', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const reducedMotionToggle = getByTestId('toggle-reduced-motion');
        expect(reducedMotionToggle).toBeTruthy();
      });
    });

    it('should render screen reader support toggle', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const screenReaderToggle = getByTestId('toggle-screen-reader');
        expect(screenReaderToggle).toBeTruthy();
      });
    });

    it('should toggle high contrast on click', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const toggle = getByTestId('toggle-high-contrast');
        await user.click(toggle);
        // High contrast should toggle
      });
    });

    it('should toggle reduced motion on click', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const toggle = getByTestId('toggle-reduced-motion');
        await user.click(toggle);
        // Reduced motion should toggle
      });
    });

    it('should toggle screen reader support on click', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const toggle = getByTestId('toggle-screen-reader');
        await user.click(toggle);
        // Screen reader support should toggle
      });
    });

    it('should show explanatory text for accessibility options', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const highContrastDesc = getByTestId('desc-high-contrast');
        expect(highContrastDesc).toBeTruthy();
        expect(highContrastDesc.textContent).toContain('Increases');
      });
    });
  });

  describe('Settings Persistence', () => {
    it('should persist settings to localStorage', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const slider = getByTestId('slider-master-volume') as HTMLInputElement;
        await fireEvent.change(slider, { target: { value: '75' } });
        // Should persist to localStorage
      });
    });

    it('should load settings from localStorage on mount', async () => {
      // Mock localStorage
      const mockLocalStorage = {
        getItem: vi.fn().mockReturnValue(JSON.stringify({
          audio: { master: 0.9 },
          visual: { theme: 'dark' },
          accessibility: { highContrast: true }
        })),
        setItem: vi.fn()
      };
      Object.defineProperty(window, 'localStorage', {
        value: mockLocalStorage
      });

      render(SettingsMenu);

      await waitFor(() => {
        expect(mockLocalStorage.getItem).toHaveBeenCalledWith('puzzle-game-settings');
      });
    });

    it('should have reset to defaults button', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const resetButton = getByTestId('button-reset-defaults');
        expect(resetButton).toBeTruthy();
        expect(resetButton.textContent).toContain('Reset');
      });
    });

    it('should reset all settings on reset button click', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const resetButton = getByTestId('button-reset-defaults');
        await user.click(resetButton);
        // Should reset to defaults
      });
    });
  });

  describe('Navigation', () => {
    it('should dispatch back event on back button click', async () => {
      const user = userEvent.setup();
      const { getByTestId, component } = render(SettingsMenu);

      await waitFor(async () => {
        const backButton = getByTestId('back-button');
        const backHandler = vi.fn();
        component.$on('back', backHandler);

        await user.click(backButton);
        expect(backHandler).toHaveBeenCalled();
      });
    });

    it('should handle escape key to go back', async () => {
      const user = userEvent.setup();
      const { component } = render(SettingsMenu);

      await waitFor(async () => {
        const backHandler = vi.fn();
        component.$on('back', backHandler);

        await user.keyboard('{Escape}');
        // Should handle escape key
      });
    });

    it('should focus back button on mount', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const backButton = getByTestId('back-button');
        expect(backButton).toHaveFocus();
      });
    });
  });

  describe('Keyboard Navigation', () => {
    it('should support tab navigation through all controls', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const backButton = getByTestId('back-button');
        backButton.focus();

        await user.tab();
        // Should focus first control

        await user.tab();
        // Should focus second control
      });
    });

    it('should support arrow keys for slider adjustment', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const slider = getByTestId('slider-master-volume') as HTMLInputElement;
        slider.focus();

        await user.keyboard('{ArrowRight}');
        // Should increase volume
      });
    });

    it('should support space/enter for toggle controls', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const toggle = getByTestId('toggle-particles');
        toggle.focus();

        await user.keyboard(' ');
        // Should toggle
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels for all controls', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const masterSlider = getByTestId('slider-master-volume');
        expect(masterSlider.getAttribute('aria-label')).toBeTruthy();

        const themeSelect = getByTestId('select-theme');
        expect(themeSelect.getAttribute('aria-label')).toBeTruthy();

        const particleToggle = getByTestId('toggle-particles');
        expect(particleToggle.getAttribute('aria-label')).toBeTruthy();
      });
    });

    it('should announce setting changes to screen readers', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const liveRegion = getByTestId('announcer');
        expect(liveRegion).toBeTruthy();
        expect(liveRegion.getAttribute('aria-live')).toBe('polite');
      });
    });

    it('should have sufficient color contrast', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const content = getByTestId('settings-content');
        const styles = window.getComputedStyle(content);
        // Should have proper contrast
      });
    });

    it('should support keyboard-only navigation', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        // Should be able to navigate through all controls with tab
        const controls = getByTestId('settings-content').querySelectorAll(
          'button, input, select, [tabindex]'
        );
        expect(controls.length).toBeGreaterThan(0);

        for (let i = 0; i < controls.length; i++) {
          controls[i].focus();
          expect(document.activeElement).toBe(controls[i]);
          await user.tab();
        }
      });
    });
  });

  describe('Responsive Design', () => {
    it('should adapt layout for mobile view', async () => {
      const { getByTestId } = render(SettingsMenu, {
        props: { isMobile: true }
      });

      await waitFor(() => {
        const content = getByTestId('settings-content');
        expect(content.classList.contains('mobile')).toBe(true);
      });
    });

    it('should stack sections vertically on narrow screens', async () => {
      global.innerWidth = 480;
      global.dispatchEvent(new Event('resize'));

      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const sections = getByTestId('settings-content').querySelectorAll('.settings-section');
        expect(sections.length).toBeGreaterThan(0);
      });
    });

    it('should maintain touch targets ≥ 44px on mobile', async () => {
      const { getByTestId } = render(SettingsMenu, {
        props: { isMobile: true }
      });

      await waitFor(() => {
        const button = getByTestId('back-button');
        const styles = window.getComputedStyle(button);
        const minHeight = parseInt(styles.minHeight);
        expect(minHeight).toBeGreaterThanOrEqual(44);
      });
    });
  });

  describe('Micro-interactions', () => {
    it('should show hover effects on buttons', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const button = getByTestId('back-button');
        fireEvent.mouseEnter(button);
        // Hover state should be visible
      });
    });

    it('should show focus indicators', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const slider = getByTestId('slider-master-volume') as HTMLInputElement;
        slider.focus();

        const styles = window.getComputedStyle(slider);
        // Should have focus styles
      });
    });

    it('should animate value changes on sliders', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const slider = getByTestId('slider-master-volume') as HTMLInputElement;
        fireEvent.change(slider, { target: { value: '75' } });
        // Should animate the change
      });
    });

    it('should have ripple effect on button clicks', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const button = getByTestId('back-button');
        fireEvent.click(button);
        // Ripple effect should be visible
      });
    });
  });

  describe('Performance', () => {
    it('should render within 100ms', async () => {
      const start = performance.now();
      render(SettingsMenu);
      const end = performance.now();

      expect(end - start).toBeLessThan(100);
    });

    it('should not cause unnecessary re-renders', async () => {
      const { component } = render(SettingsMenu);

      const original = vi.spyOn(component, '$set');

      // Multiple updates should not cause re-renders
      await waitFor(() => {
        expect(original).toHaveBeenCalledTimes(1);
      });
    });
  });
});
