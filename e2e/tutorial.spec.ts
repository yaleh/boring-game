/**
 * E2E Test: Tutorial System
 * Tests tutorial flow, onboarding, and user guidance
 */

import { test, expect } from '@playwright/test';

test.describe('Tutorial System', () => {
	test.beforeEach(async ({ page }) => {
		// Navigate to the game
		await page.goto('/');

		// Clear progress for clean tests
		await page.evaluate(() => {
			localStorage.clear();
			sessionStorage.clear();
		});
	});

	test('should show tutorial on first game start', async ({ page }) => {
		// Start new game
		await page.click('[data-testid="new-game-button"]');

		// Verify tutorial is displayed
		await expect(page.locator('[data-testid="tutorial-overlay"]')).toBeVisible();

		// Verify tutorial step is shown
		await expect(page.locator('[data-testid="tutorial-step"]')).toBeVisible();

		// Verify welcome message
		await expect(page.locator('[data-testid="tutorial-title"]')).toContainText('Welcome');
	});

	test('should display tutorial steps in sequence', async ({ page }) => {
		// Start tutorial
		await page.click('[data-testid="new-game-button"]');

		// Verify first step
		await expect(page.locator('[data-testid="tutorial-title"]')).toContainText('Welcome');

		// Move to next step
		await page.click('[data-testid="tutorial-next"]');

		// Verify second step
		await expect(page.locator('[data-testid="tutorial-title"]')).toContainText('Scoring');

		// Continue through all steps
		const tutorialSteps = ['welcome', 'scoring', 'combos', 'objectives', 'complete'];
		let currentStepIndex = 1; // Already on first step

		while (currentStepIndex < tutorialSteps.length) {
			await page.click('[data-testid="tutorial-next"]');
			currentStepIndex++;

			// Wait for step to change
			await page.waitForTimeout(500);
		}

		// Verify tutorial is complete
		await expect(page.locator('[data-testid="tutorial-complete"]')).toBeVisible();
	});

	test('should skip tutorial', async ({ page }) => {
		// Start tutorial
		await page.click('[data-testid="new-game-button"]');

		// Verify tutorial is active
		await expect(page.locator('[data-testid="tutorial-overlay"]')).toBeVisible();

		// Click skip button
		await page.click('[data-testid="tutorial-skip"]');

		// Confirm skip
		await page.click('[data-testid="confirm-skip"]');

		// Verify tutorial is dismissed
		await expect(page.locator('[data-testid="tutorial-overlay"]')).not.toBeVisible();

		// Verify game is ready to play
		await expect(page.locator('[data-testid="game-grid"]')).toBeVisible();
	});

	test('should allow tutorial pause and resume', async ({ page }) => {
		// Start tutorial
		await page.click('[data-testid="new-game-button"]');

		// Pause tutorial
		await page.click('[data-testid="tutorial-pause"]');

		// Verify tutorial is paused
		await expect(page.locator('[data-testid="tutorial-paused"]')).toBeVisible();

		// Resume tutorial
		await page.click('[data-testid="tutorial-resume"]');

		// Verify tutorial is active again
		await expect(page.locator('[data-testid="tutorial-overlay"]')).toBeVisible();
	});

	test('should track tutorial progress', async ({ page }) => {
		// Start tutorial
		await page.click('[data-testid="new-game-button"]');

		// Verify progress bar
		await expect(page.locator('[data-testid="tutorial-progress-bar"]')).toBeVisible();

		// Verify initial progress (0%)
		await expect(page.locator('[data-testid="tutorial-progress-text"]')).toContainText('0%');

		// Complete first step
		await page.click('[data-testid="tutorial-next"]');
		await page.waitForTimeout(500);

		// Verify progress increased (20% for first of 5 steps)
		const progressText = await page.locator('[data-testid="tutorial-progress-text"]').textContent();
		expect(progressText).toMatch(/[1-9]\d*%/);

		// Complete another step
		await page.click('[data-testid="tutorial-next"]');
		await page.waitForTimeout(500);

		// Verify progress increased
		const newProgressText = await page.locator('[data-testid="tutorial-progress-text"]').textContent();
		expect(newProgressText).toMatch(/[2-9]\d*%/);
	});

	test('should highlight game elements during tutorial', async ({ page }) => {
		// Start tutorial
		await page.click('[data-testid="new-game-button"]');

		// Verify tutorial overlay covers screen
		await expect(page.locator('[data-testid="tutorial-overlay"]')).toHaveClass(/active/);

		// Verify highlighted element is shown
		const highlight = page.locator('[data-testid="tutorial-highlight"]');
		if (await highlight.isVisible()) {
			// Verify highlight position
			const highlightBox = await highlight.boundingBox();
			expect(highlightBox?.width).toBeGreaterThan(0);
			expect(highlightBox?.height).toBeGreaterThan(0);
		}

		// Verify instructions are clear
		await expect(page.locator('[data-testid="tutorial-description"]')).toBeVisible();
		await expect(page.locator('[data-testid="tutorial-description"]')).toContainText(/match|click|score/);
	});

	test('should dismiss tutorial on completion', async ({ page }) => {
		// Start and complete tutorial
		await page.click('[data-testid="new-game-button"]');

		// Skip to last step
		await page.click('[data-testid="tutorial-next"]');
		await page.waitForTimeout(300);
		await page.click('[data-testid="tutorial-next"]');
		await page.waitForTimeout(300);
		await page.click('[data-testid="tutorial-next"]');
		await page.waitForTimeout(300);
		await page.click('[data-testid="tutorial-next"]');

		// Click complete
		await page.click('[data-testid="tutorial-complete-button"]');

		// Verify tutorial is dismissed
		await expect(page.locator('[data-testid="tutorial-overlay"]')).not.toBeVisible();

		// Verify game is ready
		await expect(page.locator('[data-testid="game-grid"]')).toBeVisible();
	});

	test('should not show tutorial for returning players', async ({ page }) => {
		// Complete tutorial first
		await page.click('[data-testid="new-game-button"]');
		await page.click('[data-testid="tutorial-skip"]');
		await page.click('[data-testid="confirm-skip"]');

		// Start new game
		await page.click('[data-testid="new-game-button"]');

		// Tutorial should not be shown
		await expect(page.locator('[data-testid="tutorial-overlay"]')).not.toBeVisible();

		// Game should start directly
		await expect(page.locator('[data-testid="game-grid"]')).toBeVisible();
	});

	test('should restart tutorial from settings', async ({ page }) => {
		// Complete tutorial first
		await page.click('[data-testid="new-game-button"]');
		await page.click('[data-testid="tutorial-skip"]');
		await page.click('[data-testid="confirm-skip"]');

		// Open menu/settings
		await page.click('[data-testid="menu-button"]');

		// Find restart tutorial option
		await page.click('[data-testid="restart-tutorial"]');

		// Verify tutorial starts again
		await expect(page.locator('[data-testid="tutorial-overlay"]')).toBeVisible();
		await expect(page.locator('[data-testid="tutorial-title"]')).toContainText('Welcome');
	});

	test('should handle tutorial navigation correctly', async ({ page }) => {
		// Start tutorial
		await page.click('[data-testid="new-game-button"]');

		// Go to second step
		await page.click('[data-testid="tutorial-next"]');

		// Go back to first step
		await page.click('[data-testid="tutorial-back"]');

		// Verify we're back to first step
		await expect(page.locator('[data-testid="tutorial-title"]')).toContainText('Welcome');

		// Verify progress reset
		await expect(page.locator('[data-testid="tutorial-progress-text"]')).toContainText('0%');
	});

	test('should show tutorial step numbers', async ({ page }) => {
		// Start tutorial
		await page.click('[data-testid="new-game-button"]');

		// Verify step indicator
		await expect(page.locator('[data-testid="tutorial-step-indicator"]')).toBeVisible();

		// Verify current step is highlighted
		await expect(page.locator('[data-testid="tutorial-step-1"]')).toHaveClass(/active/);

		// Verify other steps are not active
		await expect(page.locator('[data-testid="tutorial-step-2"]')).not.toHaveClass(/active/);

		// Navigate to next step
		await page.click('[data-testid="tutorial-next"]');

		// Verify step 2 is now active
		await expect(page.locator('[data-testid="tutorial-step-2"]')).toHaveClass(/active/);
	});

	test('should auto-advance on user interaction', async ({ page }) => {
		// Start tutorial
		await page.click('[data-testid="new-game-button"]');

		// Wait for auto-advance (if tutorial has timed steps)
		// Or interact as instructed
		await page.waitForTimeout(3000);

		// Verify tutorial progresses automatically for 'wait' type steps
		const progressText = await page.locator('[data-testid="tutorial-progress-text"]').textContent();
		const hasProgressed = progressText !== '0%';
		expect(hasProgressed).toBe(true);
	});
});
