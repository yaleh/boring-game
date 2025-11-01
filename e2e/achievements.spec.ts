/**
 * E2E Test: Achievement System
 * Tests achievement unlocking, tracking, and display
 */

import { test, expect } from '@playwright/test';

test.describe('Achievement System', () => {
	test.beforeEach(async ({ page }) => {
		// Navigate to the game
		await page.goto('/');

		// Clear any existing progress for clean tests
		await page.evaluate(() => {
			localStorage.clear();
			sessionStorage.clear();
		});
	});

	test('should display achievements screen', async ({ page }) => {
		// Navigate to achievements
		await page.click('[data-testid="achievements-button"]');

		// Verify achievements list is visible
		await expect(page.locator('[data-testid="achievements-list"]')).toBeVisible();

		// Verify achievements are loaded
		const achievementCount = await page.locator('[data-testid^="achievement-"]').count();
		expect(achievementCount).toBeGreaterThanOrEqual(10);
	});

	test('should show locked achievements by default', async ({ page }) => {
		// Navigate to achievements
		await page.click('[data-testid="achievements-button"]');

		// Verify first achievement is locked
		await expect(page.locator('[data-testid="achievement-first_win"]')).toHaveClass(/locked/);

		// Verify locked icon is shown
		await expect(page.locator('[data-testid="achievement-first_win"] [data-testid="locked-icon"]')).toBeVisible();

		// Verify unlocked icon is not shown
		await expect(page.locator('[data-testid="achievement-first_win"] [data-testid="unlocked-icon"]')).not.toBeVisible();
	});

	test('should unlock first victory achievement', async ({ page }) => {
		// Complete first level
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-1"]');
		await completeLevel(page, 1);
		await page.click('[data-testid="back-to-levels"]');

		// Navigate to achievements
		await page.click('[data-testid="achievements-button"]');

		// Verify first victory achievement is unlocked
		await expect(page.locator('[data-testid="achievement-first_win"]')).toHaveClass(/unlocked/);

		// Verify unlocked icon is shown
		await expect(page.locator('[data-testid="achievement-first_win"] [data-testid="unlocked-icon"]')).toBeVisible();

		// Verify lock icon is hidden
		await expect(page.locator('[data-testid="achievement-first_win"] [data-testid="locked-icon"]')).not.toBeVisible();
	});

	test('should show achievement notification', async ({ page }) => {
		// Complete first level
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-1"]');

		// Complete level
		await completeLevel(page, 1);

		// Wait for achievement notification
		await expect(page.locator('[data-testid="achievement-notification"]')).toBeVisible();

		// Verify notification shows achievement name
		await expect(page.locator('[data-testid="achievement-notification"]')).toContainText('First Victory');

		// Verify notification can be dismissed
		await page.click('[data-testid="notification-close"]');
		await expect(page.locator('[data-testid="achievement-notification"]')).not.toBeVisible();
	});

	test('should unlock multiple achievements', async ({ page }) => {
		// Complete multiple levels
		for (let i = 1; i <= 5; i++) {
			await page.click('[data-testid="levels-button"]');
			await page.click(`[data-testid="level-${i}"]`);
			await completeLevel(page, i);
			await page.click('[data-testid="back-to-levels"]');
		}

		// Navigate to achievements
		await page.click('[data-testid="achievements-button"]');

		// Verify multiple achievements are unlocked
		await expect(page.locator('[data-testid="achievement-first_win"]')).toHaveClass(/unlocked/);
		await expect(page.locator('[data-testid="achievement-perfect_player"]')).toHaveClass(/unlocked/);
		await expect(page.locator('[data-testid="achievement-dedicated"]')).not.toHaveClass(/unlocked/);
	});

	test('should display achievement progress', async ({ page }) => {
		// Start a level
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-1"]');

		// Navigate to achievements without completing
		await page.click('[data-testid="achievements-button"]');

		// Look for achievements with progress indicators
		const achievementsWithProgress = await page.locator('[data-testid*="progress-bar"]').count();
		expect(achievementsWithProgress).toBeGreaterThan(0);

		// Verify progress percentages are shown
		await expect(page.locator('[data-testid="achievement-persistent"] [data-testid="progress-text"]')).toContainText('%');
	});

	test('should show achievement details on click', async ({ page }) => {
		await page.click('[data-testid="achievements-button"]');

		// Click on an achievement
		await page.click('[data-testid="achievement-combo_king"]');

		// Verify details modal/panel opens
		await expect(page.locator('[data-testid="achievement-details"]')).toBeVisible();

		// Verify achievement name is shown
		await expect(page.locator('[data-testid="achievement-name"]')).toContainText('Combo King');

		// Verify description is shown
		await expect(page.locator('[data-testid="achievement-description"]')).toContainText('Create a 10+ combo chain');

		// Verify icon is displayed
		await expect(page.locator('[data-testid="achievement-icon"]')).toBeVisible();

		// Verify progress is shown if applicable
		const progressElement = page.locator('[data-testid="achievement-progress"]');
		if (await progressElement.isVisible()) {
			await expect(progressElement).toContainText('%');
		}
	});

	test('should filter achievements by status', async ({ page }) => {
		await page.click('[data-testid="achievements-button"]');

		// Filter by unlocked
		await page.click('[data-testid="filter-unlocked"]');
		let unlockedCount = await page.locator('[data-testid^="achievement-"]').count();
		expect(unlockedCount).toBe(0); // None unlocked yet

		// Filter by locked
		await page.click('[data-testid="filter-locked"]');
		let lockedCount = await page.locator('[data-testid^="achievement-"]').count();
		expect(lockedCount).toBeGreaterThan(0);

		// Filter by all
		await page.click('[data-testid="filter-all"]');
		let allCount = await page.locator('[data-testid^="achievement-"]').count();
		expect(allCount).toBeGreaterThan(lockedCount);
	});

	test('should display total achievement stats', async ({ page }) => {
		// Complete first level to unlock an achievement
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-1"]');
		await completeLevel(page, 1);
		await page.click('[data-testid="back-to-levels"]');

		// Navigate to achievements
		await page.click('[data-testid="achievements-button"]');

		// Verify stats panel is visible
		await expect(page.locator('[data-testid="achievement-stats"]')).toBeVisible();

		// Verify unlocked count
		await expect(page.locator('[data-testid="unlocked-count"]')).toContainText('1');

		// Verify locked count
		await expect(page.locator('[data-testid="locked-count"]')).toContainText('9');

		// Verify percentage
		await expect(page.locator('[data-testid="completion-percentage"]')).toContainText('10');
	});

	test('should persist achievements across sessions', async ({ page }) => {
		// Complete first level
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-1"]');
		await completeLevel(page, 1);

		// Get current achievement state
		const unlockedAchievements = await page.evaluate(() => {
			const achievements = JSON.parse(localStorage.getItem('achievements') || '{}');
			return Object.values(achievements).filter((a: any) => a.unlocked).length;
		});

		expect(unlockedAchievements).toBeGreaterThan(0);

		// Refresh page
		await page.reload();

		// Navigate to achievements
		await page.click('[data-testid="achievements-button"]');

		// Verify achievements persist
		await expect(page.locator('[data-testid="achievement-first_win"]')).toHaveClass(/unlocked/);
	});

	test('should unlock score-related achievements', async ({ page }) => {
		// Start a level
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-1"]');

		// Play to achieve high score
		await playHighScore(page, 15000);

		// Complete level with high score
		await completeLevel(page, 1, 15000);

		// Navigate to achievements
		await page.click('[data-testid="achievements-button"]');

		// Verify score master achievement
		await expect(page.locator('[data-testid="achievement-score_master"]')).toHaveClass(/unlocked/);
	});

	test('should show recently unlocked achievements', async ({ page }) => {
		// Complete first level
		await page.click('[data-testid="levels-button"]');
		await page.click('[data-testid="level-1"]');
		await completeLevel(page, 1);

		// Navigate to achievements
		await page.click('[data-testid="achievements-button"]');

		// Verify recently unlocked section exists
		const recentlyUnlocked = page.locator('[data-testid="recently-unlocked"]');
		if (await recentlyUnlocked.isVisible()) {
			// Verify recently unlocked achievement is shown
			await expect(recentlyUnlocked.locator('[data-testid="achievement-first_win"]')).toBeVisible();

			// Verify timestamp is shown
			await expect(recentlyUnlocked.locator('[data-testid="unlock-time"]')).toBeVisible();
		}
	});
});

/**
 * Helper function to complete a level
 */
async function completeLevel(page: any, levelId: number, score: number = 3000): Promise<void> {
	try {
		// Make moves to simulate gameplay
		const moves = 15;
		for (let i = 0; i < moves; i++) {
			const directions = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
			const direction = directions[Math.floor(Math.random() * directions.length)];
			await page.keyboard.press(direction);
			await page.waitForTimeout(300);
		}

		// Wait for level completion
		await page.waitForSelector('[data-testid="level-complete"]', { timeout: 10000 });
	} catch (error) {
		// Use test mode if available
		await page.evaluate((scoreValue: number) => {
			// @ts-ignore
			if (window.completeTestLevel) {
				// @ts-ignore
				window.completeTestLevel(scoreValue);
			}
		}, score);

		await page.waitForSelector('[data-testid="level-complete"]', { timeout: 5000 });
	}
}

/**
 * Helper function to play for high score
 */
async function playHighScore(page: any, targetScore: number): Promise<void> {
	// Make many moves to build score
	const moves = 50;
	for (let i = 0; i < moves; i++) {
		// Try to create combos
		const directions = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
		const direction = directions[i % 4];
		await page.keyboard.press(direction);
		await page.waitForTimeout(200);
	}
}
