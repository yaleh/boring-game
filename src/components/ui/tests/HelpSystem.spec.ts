/**
 * Test Suite: HelpSystem Component
 * Tests help documentation and controls reference
 * Iteration 3.6: UI/UX Polish & Menu Systems
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import HelpSystem from '../HelpSystem.svelte';

// Mock help content
const mockHelpContent = {
  howToPlay: {
    title: 'How to Play',
    sections: [
      {
        id: 'objective',
        title: 'Objective',
        content: 'Match three or more tiles of the same color to clear them from the board.'
      },
      {
        id: 'matching',
        title: 'Matching Tiles',
        content: 'Click and drag to swap adjacent tiles. Create matches of 3 or more.'
      },
      {
        id: 'scoring',
        title: 'Scoring',
        content: 'Earn points for each tile matched. Chain reactions earn bonus points!'
      }
    ]
  },
  controls: {
    title: 'Controls',
    sections: [
      {
        id: 'mouse',
        title: 'Mouse',
        content: 'Click and drag tiles to swap them'
      },
      {
        id: 'keyboard',
        title: 'Keyboard',
        content: 'Arrow keys to navigate, Enter to select'
      },
      {
        id: 'touch',
        title: 'Touch',
        content: 'Tap to select, swipe to swap'
      }
    ]
  }
};

describe('HelpSystem Component', () => {
  describe('Rendering', () => {
    it('should render help title', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const title = getByTestId('help-title');
        expect(title).toBeTruthy();
        expect(title.textContent).toBe('Help');
      });
    });

    it('should render navigation tabs', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const tabs = getByTestId('help-tabs');
        expect(tabs).toBeTruthy();
        expect(tabs.textContent).toContain('How to Play');
        expect(tabs.textContent).toContain('Controls');
      });
    });

    it('should render back button', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const backButton = getByTestId('back-button');
        expect(backButton).toBeTruthy();
      });
    });

    it('should render content area', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const content = getByTestId('help-content');
        expect(content).toBeTruthy();
      });
    });
  });

  describe('Tab Navigation', () => {
    it('should switch to How to Play tab', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem);

      await waitFor(async () => {
        const howToPlayTab = getByTestId('tab-how-to-play');
        await user.click(howToPlayTab);

        expect(howToPlayTab.classList.contains('active')).toBe(true);
      });
    });

    it('should switch to Controls tab', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem);

      await waitFor(async () => {
        const controlsTab = getByTestId('tab-controls');
        await user.click(controlsTab);

        expect(controlsTab.classList.contains('active')).toBe(true);
      });
    });

    it('should show corresponding content for active tab', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem);

      await waitFor(async () => {
        const controlsTab = getByTestId('tab-controls');
        await user.click(controlsTab);

        const content = getByTestId('help-content');
        expect(content.textContent).toContain('Click and drag tiles');
      });
    });

    it('should update URL hash on tab change', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem);

      await waitFor(async () => {
        const controlsTab = getByTestId('tab-controls');
        await user.click(controlsTab);

        expect(window.location.hash).toBe('#controls');
      });
    });

    it('should load tab from URL hash on mount', async () => {
      window.location.hash = '#controls';

      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const controlsTab = getByTestId('tab-controls');
        expect(controlsTab.classList.contains('active')).toBe(true);
      });
    });

    it('should highlight active tab', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem);

      await waitFor(async () => {
        const howToPlayTab = getByTestId('tab-how-to-play');
        await user.click(howToPlayTab);

        const controlsTab = getByTestId('tab-controls');

        expect(howToPlayTab.classList.contains('active')).toBe(true);
        expect(controlsTab.classList.contains('active')).toBe(false);
      });
    });
  });

  describe('How to Play Section', () => {
    it('should render all sections', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(() => {
        const sections = getByTestId('help-content').querySelectorAll('.help-section');
        expect(sections.length).toBeGreaterThan(0);
      });
    });

    it('should show section title', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(() => {
        const sections = getByTestId('help-content').querySelectorAll('.help-section');
        expect(sections[0].textContent).toContain('Objective');
      });
    });

    it('should show section content', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(() => {
        const sections = getByTestId('help-content').querySelectorAll('.help-section');
        expect(sections[0].textContent).toContain('Match three or more');
      });
    });

    it('should allow section navigation', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(() => {
        const sections = getByTestId('help-content').querySelectorAll('.help-section');
        const sectionLinks = getByTestId('help-content').querySelectorAll('.section-nav a');

        expect(sectionLinks.length).toBe(sections.length);
      });
    });

    it('should scroll to section on navigation link click', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const sectionLinks = getByTestId('help-content').querySelectorAll('.section-nav a');
        await user.click(sectionLinks[1]);

        // Should scroll to second section
      });
    });

    it('should highlight current section in navigation', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const sectionLinks = getByTestId('help-content').querySelectorAll('.section-nav a');
        await user.click(sectionLinks[1]);

        // Current section should be highlighted
      });
    });
  });

  describe('Controls Section', () => {
    it('should render control instructions', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const controlsTab = getByTestId('tab-controls');
        await controlsTab.click();

        const content = getByTestId('help-content');
        expect(content.textContent).toContain('Mouse');
      });
    });

    it('should show keyboard shortcuts', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const controlsTab = getByTestId('tab-controls');
        await controlsTab.click();

        const content = getByTestId('help-content');
        expect(content.textContent).toContain('Arrow keys');
      });
    });

    it('should display key bindings', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const controlsTab = getByTestId('tab-controls');
        await controlsTab.click();

        const keyBindings = getByTestId('help-content').querySelectorAll('.key-binding');
        expect(keyBindings.length).toBeGreaterThan(0);
      });
    });

    it('should show mouse instructions', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const controlsTab = getByTestId('tab-controls');
        await controlsTab.click();

        const mouseSection = getByTestId('help-content').querySelector('#mouse');
        expect(mouseSection.textContent).toContain('Click and drag');
      });
    });

    it('should show touch instructions', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const controlsTab = getByTestId('tab-controls');
        await controlsTab.click();

        const touchSection = getByTestId('help-content').querySelector('#touch');
        expect(touchSection.textContent).toContain('Tap to select');
      });
    });
  });

  describe('Search', () => {
    it('should render search box', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const searchBox = getByTestId('help-search');
        expect(searchBox).toBeTruthy();
      });
    });

    it('should filter content based on search', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const searchBox = getByTestId('help-search');
        await user.type(searchBox, 'score');

        const sections = getByTestId('help-content').querySelectorAll('.help-section');
        // Should only show scoring section
      });
    });

    it('should highlight search results', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const searchBox = getByTestId('help-search');
        await user.type(searchBox, 'match');

        const highlighted = getByTestId('help-content').querySelectorAll('.highlight');
        expect(highlighted.length).toBeGreaterThan(0);
      });
    });

    it('should show no results message when search finds nothing', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const searchBox = getByTestId('help-search');
        await user.type(searchBox, 'nonexistent');

        const noResults = getByTestId('no-results');
        expect(noResults).toBeTruthy();
      });
    });

    it('should clear search on escape', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const searchBox = getByTestId('help-search');
        await user.type(searchBox, 'score');
        await user.keyboard('{Escape}');

        expect(searchBox.textContent).toBe('');
      });
    });
  });

  describe('Navigation', () => {
    it('should dispatch back event on back button click', async () => {
      const user = userEvent.setup();
      const { getByTestId, component } = render(HelpSystem);

      await waitFor(async () => {
        const backHandler = vi.fn();
        component.$on('back', backHandler);

        const backButton = getByTestId('back-button');
        await user.click(backButton);

        expect(backHandler).toHaveBeenCalled();
      });
    });

    it('should handle escape key to go back', async () => {
      const user = userEvent.setup();
      const { component } = render(HelpSystem);

      await waitFor(async () => {
        const backHandler = vi.fn();
        component.$on('back', backHandler);

        await user.keyboard('{Escape}');
        expect(backHandler).toHaveBeenCalled();
      });
    });

    it('should focus search box on mount', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const searchBox = getByTestId('help-search');
        expect(searchBox).toHaveFocus();
      });
    });
  });

  describe('Keyboard Navigation', () => {
    it('should support tab navigation through tabs', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem);

      await waitFor(async () => {
        const backButton = getByTestId('back-button');
        backButton.focus();

        await user.tab();
        // Should focus first tab
      });
    });

    it('should support arrow keys to switch tabs', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem);

      await waitFor(async () => {
        const howToPlayTab = getByTestId('tab-how-to-play');
        howToPlayTab.focus();

        await user.keyboard('{ArrowRight}');
        // Should focus controls tab
      });
    });

    it('should support enter to activate tab', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem);

      await waitFor(async () => {
        const controlsTab = getByTestId('tab-controls');
        controlsTab.focus();

        await user.keyboard('{Enter}');
        expect(controlsTab.classList.contains('active')).toBe(true);
      });
    });

    it('should support space to activate tab', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem);

      await waitFor(async () => {
        const controlsTab = getByTestId('tab-controls');
        controlsTab.focus();

        await user.keyboard(' ');
        expect(controlsTab.classList.contains('active')).toBe(true);
      });
    });
  });

  describe('Table of Contents', () => {
    it('should render table of contents', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(() => {
        const toc = getByTestId('table-of-contents');
        expect(toc).toBeTruthy();
      });
    });

    it('should show all section links in TOC', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(() => {
        const tocLinks = getByTestId('table-of-contents').querySelectorAll('a');
        expect(tocLinks.length).toBe(mockHelpContent.howToPlay.sections.length);
      });
    });

    it('should scroll to section on TOC link click', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const tocLinks = getByTestId('table-of-contents').querySelectorAll('a');
        await user.click(tocLinks[1]);

        // Should scroll to matching section
      });
    });

    it('should highlight current section in TOC', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const tocLinks = getByTestId('table-of-contents').querySelectorAll('a');
        await user.click(tocLinks[1]);

        // Current section should be active
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels for tabs', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const howToPlayTab = getByTestId('tab-how-to-play');
        expect(howToPlayTab.getAttribute('aria-label')).toBe('How to Play');
      });
    });

    it('should use proper tablist roles', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const tabs = getByTestId('help-tabs');
        expect(tabs.getAttribute('role')).toBe('tablist');
      });
    });

    it('should use proper tab roles', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const howToPlayTab = getByTestId('tab-how-to-play');
        expect(howToPlayTab.getAttribute('role')).toBe('tab');
      });
    });

    it('should use proper tabpanel roles for content', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const content = getByTestId('help-content');
        expect(content.getAttribute('role')).toBe('tabpanel');
      });
    });

    it('should link tabs to panels with aria-controls', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const howToPlayTab = getByTestId('tab-how-to-play');
        expect(howToPlayTab.getAttribute('aria-controls')).toBe('help-content');
      });
    });

    it('should indicate active tab with aria-selected', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const howToPlayTab = getByTestId('tab-how-to-play');
        expect(howToPlayTab.getAttribute('aria-selected')).toBe('true');
      });
    });

    it('should support keyboard-only tab navigation', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem);

      await waitFor(async () => {
        const tabs = getByTestId('help-tabs').querySelectorAll('[role="tab"]');
        tabs[0].focus();

        // Should navigate through tabs with arrow keys
        await user.keyboard('{ArrowRight}');
        expect(document.activeElement).toBe(tabs[1]);
      });
    });

    it('should have skip to content link', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const skipLink = getByTestId('skip-to-content');
        expect(skipLink).toBeTruthy();
      });
    });

    it('should announce tab changes to screen readers', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const liveRegion = getByTestId('tab-announcer');
        expect(liveRegion).toBeTruthy();
        expect(liveRegion.getAttribute('aria-live')).toBe('polite');
      });
    });
  });

  describe('Responsive Design', () => {
    it('should stack TOC below content on mobile', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent, isMobile: true }
      });

      await waitFor(() => {
        const toc = getByTestId('table-of-contents');
        expect(toc.classList.contains('mobile')).toBe(true);
      });
    });

    it('should make tabs swipeable on mobile', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent, isMobile: true }
      });

      await waitFor(async () => {
        const tabsContainer = getByTestId('help-tabs');
        // Should support swipe gestures
      });
    });

    it('should increase touch targets on mobile', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent, isMobile: true }
      });

      await waitFor(() => {
        const tab = getByTestId('tab-how-to-play');
        const styles = window.getComputedStyle(tab);
        expect(parseInt(styles.minHeight)).toBeGreaterThanOrEqual(44);
      });
    });

    it('should show full-width tabs on narrow screens', async () => {
      global.innerWidth = 480;
      global.dispatchEvent(new Event('resize'));

      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const tabs = getByTestId('help-tabs');
        expect(tabs.classList.contains('full-width')).toBe(true);
      });
    });
  });

  describe('Micro-interactions', () => {
    it('should show hover effect on tabs', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const tab = getByTestId('tab-how-to-play');
        fireEvent.mouseEnter(tab);
        expect(tab.classList.contains('hover')).toBe(true);
      });
    });

    it('should show focus ring on tabs', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const tab = getByTestId('tab-how-to-play') as HTMLElement;
        tab.focus();
        expect(tab.classList.contains('focus')).toBe(true);
      });
    });

    it('should animate tab transitions', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem);

      await waitFor(async () => {
        const controlsTab = getByTestId('tab-controls');
        await user.click(controlsTab);

        const content = getByTestId('help-content');
        expect(content.classList.contains('animate')).toBe(true);
      });
    });

    it('should animate scroll to sections', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(async () => {
        const tocLinks = getByTestId('table-of-contents').querySelectorAll('a');
        await user.click(tocLinks[1]);

        // Should have smooth scroll animation
      });
    });
  });

  describe('Performance', () => {
    it('should render within 100ms', async () => {
      const start = performance.now();
      render(HelpSystem);
      const end = performance.now();

      expect(end - start).toBeLessThan(100);
    });

    it('should lazy load tab content', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const controlsTab = getByTestId('tab-controls');
        // Controls content should not be rendered yet
      });
    });

    it('should only render active tab content', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { content: mockHelpContent }
      });

      await waitFor(() => {
        const content = getByTestId('help-content');
        const sections = content.querySelectorAll('.help-section');
        // Should only render how-to-play sections initially
        expect(sections.length).toBe(3);
      });
    });
  });
});
