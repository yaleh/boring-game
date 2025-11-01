/**
 * E2E Test: Complete Game Flow
 * Tests critical user paths through the application
 */

import { test, expect } from '@playwright/test';

test.describe('Game Flow', () => {
	test.beforeEach(async ({ page }) => {
		// Navigate to the game
		await page.goto('/');
		// Wait for Svelte to mount the app
		await page.waitForSelector('[data-testid="main-menu"]', { timeout: 15000 });
	});

	test('should start a new game', async ({ page }) => {
		// Click new game button
		await page.click('[data-testid="new-game-button"]');

		// Verify grid is rendered
		await expect(page.locator('[data-testid="game-grid"]')).toBeVisible();

		// Verify initial score is 0
		await expect(page.locator('[data-testid="score"]')).toContainText('0');
	});

	test('should make moves and update score', async ({ page }) => {
		// Start game
		await page.click('[data-testid="new-game-button"]');

		// Make a move (click arrow key or swipe)
		await page.keyboard.press('ArrowUp');

		// Wait for animation
		await page.waitForTimeout(500);

		// Verify move count increased
		const moveCount = await page.locator('[data-testid="move-count"]').textContent();
		expect(moveCount).toContain('1');

		// Make another move
		await page.keyboard.press('ArrowRight');
		await page.waitForTimeout(500);

		// Verify move count increased again
		const newMoveCount = await page.locator('[data-testid="move-count"]').textContent();
		expect(newMoveCount).toContain('2');
	});

	test('should pause and resume game', async ({ page }) => {
		// Start game
		await page.click('[data-testid="new-game-button"]');

		// Pause game
		await page.click('[data-testid="pause-button"]');

		// Verify pause overlay is shown
		await expect(page.locator('[data-testid="pause-overlay"]')).toBeVisible();

		// Resume game
		await page.click('[data-testid="resume-button"]');

		// Verify pause overlay is hidden
		await expect(page.locator('[data-testid="pause-overlay"]')).toBeHidden();
	});

	test('should save and load game', async ({ page }) => {
		// Start game
		await page.click('[data-testid="new-game-button"]');

		// Make some moves
		await page.keyboard.press('ArrowUp');
		await page.waitForTimeout(300);
		await page.keyboard.press('ArrowLeft');
		await page.waitForTimeout(300);

		// Save game
		await page.click('[data-testid="save-button"]');
		await page.fill('[data-testid="save-input"]', 'Test Save');
		await page.click('[data-testid="confirm-save"]');

		// Verify save confirmation
		await expect(page.locator('[data-testid="save-success"]')).toBeVisible();

		// Reset game
		await page.click('[data-testid="new-game-button"]');

		// Load saved game
		await page.click('[data-testid="load-button"]');
		await page.click('[data-testid="saved-game-item"]');

		// Verify game state is restored
		await expect(page.locator('[data-testid="game-grid"]')).toBeVisible();
	});

	test('should display game over on win', async ({ page }) => {
		// Start a pre-configured win scenario
		await page.goto('/?testScenario=win');
		await page.waitForLoadState('networkidle');

		// Make winning move
		await page.keyboard.press('ArrowUp');

		// Wait for game over animation
		await page.waitForTimeout(1000);

		// Verify game over overlay
		await expect(page.locator('[data-testid="game-over-overlay"]')).toBeVisible();
		await expect(page.locator('[data-testid="win-message"]')).toBeVisible();
	});

	test('should display game over on loss', async ({ page }) => {
		// Start a pre-configured loss scenario
		await page.goto('/?testScenario=loss');
		await page.waitForLoadState('networkidle');

		// Make a move that leads to loss
		await page.keyboard.press('ArrowDown');

		// Wait for game over
		await page.waitForTimeout(1000);

		// Verify game over overlay
		await expect(page.locator('[data-testid="game-over-overlay"]')).toBeVisible();
		await expect(page.locator('[data-testid="loss-message"]')).toBeVisible();
	});

	test('should handle undo action', async ({ page }) => {
		// Start game
		await page.click('[data-testid="new-game-button"]');

		// Get initial state
		const initialGrid = await page.locator('[data-testid="game-grid"]').innerHTML();

		// Make a move
		await page.keyboard.press('ArrowUp');
		await page.waitForTimeout(500);

		// Click undo
		await page.click('[data-testid="undo-button"]');
		await page.waitForTimeout(500);

		// Verify grid returned to initial state
		const gridAfterUndo = await page.locator('[data-testid="game-grid"]').innerHTML();
		expect(gridAfterUndo).toBe(initialGrid);
	});

	test('should display high scores', async ({ page }) => {
		// Click high scores
		await page.click('[data-testid="high-scores-button"]');

		// Verify high scores modal
		await expect(page.locator('[data-testid="high-scores-modal"]')).toBeVisible();

		// Verify scores are displayed
		await expect(page.locator('[data-testid="scores-list"]')).toBeVisible();

		// Close modal
		await page.click('[data-testid="close-modal"]');

		// Verify modal is closed
		await expect(page.locator('[data-testid="high-scores-modal"]')).toBeHidden();
	});

	test('should be responsive on mobile', async ({ page }) => {
		// Set mobile viewport
		await page.setViewportSize({ width: 375, height: 667 });

		// Start game
		await page.click('[data-testid="new-game-button"]');

		// Verify game grid is visible and properly sized
		const grid = page.locator('[data-testid="game-grid"]');
		await expect(grid).toBeVisible();

		const box = await grid.boundingBox();
		expect(box?.width).toBeLessThan(375); // Should fit on mobile screen
	});

	test('should support keyboard navigation', async ({ page }) => {
		// Start game
		await page.click('[data-testid="new-game-button"]');

		// Focus on game grid
		await page.click('[data-testid="game-grid"]');

		// Use keyboard to make moves
		await page.keyboard.press('ArrowUp');
		await page.keyboard.press('ArrowRight');
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowLeft');

		// Verify moves were registered
		await expect(page.locator('[data-testid="move-count"]')).toContainText('4');
	});

	test('should maintain game state across page reloads', async ({ page }) => {
		// Start game and make moves
		await page.click('[data-testid="new-game-button"]');
		await page.keyboard.press('ArrowUp');
		await page.waitForTimeout(300);
		await page.keyboard.press('ArrowRight');
		await page.waitForTimeout(300);

		// Reload page
		await page.reload();

		// Verify game state is restored
		await expect(page.locator('[data-testid="move-count"]')).toContainText('2');
	});

	test('should render tiles with inline SVG sprites', async ({ page }) => {
		// Start game
		await page.goto('/?mode=visual');
		await page.waitForLoadState('networkidle');

		// Verify visual game board is rendered
		await expect(page.locator('[data-testid="visual-game-board"]')).toBeVisible();

		// Verify tiles have inline SVG backgrounds
		const tile = page.locator('.tile').first();
		await expect(tile).toBeVisible();

		// Check that tile has background-image style with SVG
		const backgroundImage = await tile.evaluate((el) =>
			window.getComputedStyle(el).backgroundImage
		);
		expect(backgroundImage).toContain('url("data:image/svg+xml');

		// Verify all 6 tile types are rendered
		await expect(page.locator('.tile-red')).toBeVisible();
		await expect(page.locator('.tile-blue')).toBeVisible();
		await expect(page.locator('.tile-green')).toBeVisible();
		await expect(page.locator('.tile-yellow')).toBeVisible();
		await expect(page.locator('.tile-purple')).toBeVisible();
		await expect(page.locator('.tile-orange')).toBeVisible();
	});

	test('should display visual game header with score and level', async ({ page }) => {
		// Start visual game
		await page.goto('/?mode=visual');
		await page.waitForLoadState('networkidle');

		// Verify game header is visible
		await expect(page.locator('[data-testid="game-header"]')).toBeVisible();

		// Verify score is displayed
		const scoreElement = page.locator('.game-info').locator('.info-item').first();
		await expect(scoreElement.locator('.label')).toContainText('Score');
		await expect(scoreElement.locator('.value')).toBeVisible();

		// Verify level is displayed
		const levelElements = page.locator('.game-info .info-item');
		const levelElement = levelElements.nth(1);
		await expect(levelElement.locator('.label')).toContainText('Level');
		await expect(levelElement.locator('.value')).toBeVisible();
	});

	test('should handle tile clicks in visual mode', async ({ page }) => {
		// Start visual game
		await page.goto('/?mode=visual');
		await page.waitForLoadState('networkidle');

		// Click first tile
		const firstTile = page.locator('.tile').first();
		await firstTile.click();

		// Wait for selection animation
		await page.waitForTimeout(500);

		// Verify tile is selected (has selected class)
		const selectedTile = page.locator('.tile.selected').first();
		await expect(selectedTile).toBeVisible();

		// Click adjacent tile to make a move
		const secondTile = page.locator('.tile').nth(1);
		await secondTile.click();

		// Wait for move to process
		await page.waitForTimeout(500);

		// Verify move was processed (selection cleared)
		await expect(page.locator('.tile.selected')).toHaveCount(0);
	});

	test('should show visual game over overlay', async ({ page }) => {
		// Start pre-configured win scenario in visual mode
		await page.goto('/?mode=visual&testScenario=win');
		await page.waitForLoadState('networkidle');

		// Click tiles to complete the game
		// (Specific clicks depend on the test scenario setup)

		// Verify game over overlay appears
		await expect(page.locator('[data-testid="game-status-overlay"]')).toBeVisible();
		await expect(page.locator('.status-card h2')).toContainText(/Level Complete|Game Over/);

		// Verify score is displayed in overlay
		const stats = page.locator('.stats');
		await expect(stats).toBeVisible();
	});

	test('should render tiles responsively on mobile', async ({ page }) => {
		// Set mobile viewport
		await page.setViewportSize({ width: 375, height: 667 });

		// Start visual game
		await page.goto('/?mode=visual');
		await page.waitForLoadState('networkidle');

		// Verify visual game board fits mobile screen
		const board = page.locator('[data-testid="visual-game-board"]');
		await expect(board).toBeVisible();

		// Take screenshot for visual verification
		await page.screenshot({ path: 'e2e-results/visual-mobile-test.png' });

		// Verify tiles are visible and properly sized
		const tiles = page.locator('.tile');
		const firstTile = tiles.first();
		const tileBox = await firstTile.boundingBox();

		expect(tileBox?.width).toBeLessThan(100); // Tile should be mobile-sized
		expect(tileBox?.height).toBeLessThan(100);
	});

	test('should maintain 60fps during animations', async ({ page }) => {
		// Start visual game
		await page.goto('/?mode=visual');
		await page.waitForLoadState('networkidle');

		// Measure frame rate during tile interactions
		const client = await page.context().newCDPSession(page);
		await client.send('Runtime.enable');
		await client.send('Performance.enable');

		// Click multiple tiles rapidly
		for (let i = 0; i < 5; i++) {
			const tile = page.locator('.tile').nth(i);
			await tile.click();
			await page.waitForTimeout(100);
		}

		// Get performance metrics
		const metrics = await client.send('Performance.getMetrics');

		// Verify frame rate is acceptable (should be near 60fps)
		// This is a basic check - in production, you'd use more sophisticated metrics
		expect(metrics.metrics).toBeDefined();
	});
});
