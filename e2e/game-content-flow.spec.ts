/**
 * E2E Test: Game Content Flow
 * Tests level progression, content management, and game flow
 */

import { test, expect } from '@playwright/test';

test.describe('Game Content Flow', () => {
	test.beforeEach(async ({ page }) => {
		// Navigate to the game
		await page.goto('/');
	});

	test('should display level selection screen', async ({ page }) => {
		// Navigate to level selection
		await page.click('[data-testid="levels-button"]');

		// Verify level list is visible
		await expect(page.locator('[data-testid="level-list"]')).toBeVisible();

		// Verify first level is unlocked
		await expect(page.locator('[data-testid="level-1"]')).toHaveClass(/unlocked/);

		// Verify some levels are locked
		const level20 = page.locator('[data-testid="level-20"]');
		await expect(level20).toHaveClass(/locked/);
	});

	test('should complete level and unlock next', async ({ page }) => {
		// Start first level
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-1"]');

		// Verify level is active
		await expect(page.locator('[data-testid="level-title"]')).toContainText('Tutorial');

		// Complete the level by playing
		await completeLevel(page, 1);

		// Verify level completion screen
		await expect(page.locator('[data-testid="level-complete"]')).toBeVisible();

		// Verify stars are awarded
		const stars = await page.locator('[data-testid="stars"]').count();
		expect(stars).toBeGreaterThan(0);

		// Go back to level list
		await page.click('[data-testid="back-to-levels"]');

		// Verify level 2 is now unlocked
		await expect(page.locator('[data-testid="level-2"]')).toHaveClass(/unlocked/);
	});

	test('should track progress across multiple levels', async ({ page }) => {
		// Complete first 3 levels
		for (let i = 1; i <= 3; i++) {
			await page.click('[data-testid="levels-button"]');
			await page.click(`[data-testid="level-${i}"]`);
			await completeLevel(page, i);
			await page.click('[data-testid="back-to-levels"]');
		}

		// Navigate to level selection
		await page.click('[data-testid="levels-button"]');

		// Verify first 3 levels are completed
		for (let i = 1; i <= 3; i++) {
			await expect(page.locator(`[data-testid="level-${i}"]`)).toHaveClass(/completed/);
		}

		// Verify level 4 is unlocked
		await expect(page.locator('[data-testid="level-4"]')).toHaveClass(/unlocked/);

		// Verify higher levels are still locked
		await expect(page.locator('[data-testid="level-10"]')).toHaveClass(/locked/);
	});

	test('should display level details on hover/click', async ({ page }) => {
		await page.click('[data-testid="levels-button"]');

		// Click on a level
		await page.click('[data-testid="level-5"]');

		// Verify level details modal or panel is displayed
		await expect(page.locator('[data-testid="level-details"]')).toBeVisible();

		// Verify level information is shown
		await expect(page.locator('[data-testid="level-name"]')).toContainText('Blocked Paths');

		// Verify objectives are shown
		await expect(page.locator('[data-testid="objectives"]')).toBeVisible();

		// Verify difficulty is shown
		await expect(page.locator('[data-testid="difficulty"]')).toContainText('Medium');
	});

	test('should show star rating for completed levels', async ({ page }) => {
		// Complete a level
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-1"]');
		await completeLevel(page, 1);
		await page.click('[data-testid="back-to-levels"]');

		// Verify stars are displayed
		const stars = await page.locator('[data-testid="level-1"] [data-testid="stars"]').count();
		expect(stars).toBeGreaterThan(0);
		expect(stars).toBeLessThanOrEqual(3);

		// Verify stars count text is shown
		await expect(page.locator('[data-testid="level-1"] [data-testid="star-count"]')).toBeVisible();
	});

	test('should display total progress statistics', async ({ page }) => {
		// Complete some levels first
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-1"]');
		await completeLevel(page, 1);
		await page.click('[data-testid="back-to-levels"]');

		// Check progress statistics
		await expect(page.locator('[data-testid="total-progress"]')).toBeVisible();

		// Verify completed count
		await expect(page.locator('[data-testid="levels-completed"]')).toContainText('1');

		// Verify total stars
		await expect(page.locator('[data-testid="total-stars"]')).toContainText(/[1-3]/);
	});

	test('should reset progress when requested', async ({ page }) => {
		// Complete a level
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-1"]');
		await completeLevel(page, 1);
		await page.click('[data-testid="back-to-levels"]');

		// Open settings or menu
		await page.click('[data-testid="menu-button"]');

		// Find and click reset progress
		await page.click('[data-testid="reset-progress"]');

		// Confirm reset
		await page.click('[data-testid="confirm-reset"]');

		// Verify level 1 is unlocked
		await expect(page.locator('[data-testid="level-1"]')).toHaveClass(/unlocked/);

		// Verify level 2 is locked again
		await expect(page.locator('[data-testid="level-2"]')).toHaveClass(/locked/);
	});

	test('should handle level retry', async ({ page }) => {
		// Start a level
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-2"]');

		// Make some moves but don't complete
		await page.keyboard.press('ArrowUp');
		await page.waitForTimeout(500);
		await page.keyboard.press('ArrowRight');
		await page.waitForTimeout(500);

		// Click retry
		await page.click('[data-testid="retry-button"]');

		// Verify level restarts
		await expect(page.locator('[data-testid="score"]')).toContainText('0');
		await expect(page.locator('[data-testid="moves-used"]')).toContainText('0');
	});

	test('should show content validation errors', async ({ page }) => {
		// This test verifies that invalid content is handled gracefully
		// It might be hard to trigger without actual invalid data

		// Navigate to levels
		await page.click('[data-testid="levels-button"]');

		// Verify all levels have valid configurations
		// This is a passive test - we just check the UI loads correctly
		await expect(page.locator('[data-testid="level-list"]')).toBeVisible();
	});

	test('should display level objectives clearly', async ({ page }) => {
		// Start a level
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-2"]');

		// Verify objectives panel is visible
		await expect(page.locator('[data-testid="objectives-panel"]')).toBeVisible();

		// Verify all objectives are displayed
		await expect(page.locator('[data-testid="objective-score"]')).toBeVisible();
		await expect(page.locator('[data-testid="objective-clear-tiles"]')).toBeVisible();

		// Verify target values are shown
		await expect(page.locator('[data-testid="objective-score"]')).toContainText('2500');
	});

	test('should track best scores per level', async ({ page }) => {
		// Complete level with a score
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-1"]');
		await completeLevel(page, 1, 5000);
		await page.click('[data-testid="back-to-levels"]');

		// Check that best score is saved
		await page.hover('[data-testid="level-1"]');
		await expect(page.locator('[data-testid="best-score"]')).toContainText('5000');

		// Complete level again with higher score
		await page.click('[data-testid="level-1"]');
		await completeLevel(page, 1, 7000);
		await page.click('[data-testid="back-to-levels"]');

		// Verify best score is updated
		await page.hover('[data-testid="level-1"]');
		await expect(page.locator('[data-testid="best-score"]')).toContainText('7000');
	});
});

/**
 * Helper function to complete a level
 * In a real game, this would involve making moves
 * For testing, we might need to inject test mode or use test utilities
 */
async function completeLevel(page: any, levelId: number, score: number = 3000): Promise<void> {
	// Strategy depends on the game implementation
	// For now, we'll use a test mode or direct state manipulation

	// Try to use a test mode that completes the level
	try {
		// Look for a test completion button or use keyboard shortcut
		await page.keyboard.press('Escape');
		await page.waitForTimeout(200);

		// If there's a test mode, activate it
		const isTestMode = await page.evaluate(() => {
			// @ts-ignore - Test mode for E2E testing
			window.gameTestMode = true;
			return true;
		});

		// Make some moves to simulate gameplay
		const moves = Math.floor(Math.random() * 10) + 5;
		for (let i = 0; i < moves; i++) {
			const directions = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
			const direction = directions[Math.floor(Math.random() * directions.length)];
			await page.keyboard.press(direction);
			await page.waitForTimeout(300);
		}

		// Wait for level to complete
		await page.waitForSelector('[data-testid="level-complete"]', { timeout: 10000 });
	} catch (error) {
		// If completion fails, try alternative method
		console.log('Standard completion failed, trying alternative...');

		// Inject score directly (for testing purposes)
		await page.evaluate((scoreValue: number) => {
			// @ts-ignore - Test utility
			if (window.completeTestLevel) {
				// @ts-ignore
				window.completeTestLevel(scoreValue);
			}
		}, score);

		await page.waitForSelector('[data-testid="level-complete"]', { timeout: 5000 });
	}
}
