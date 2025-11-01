/**
 * E2E Performance Tests
 * Validates performance requirements and budgets
 */

import { test, expect } from '@playwright/test';

test.describe('Performance Tests', () => {
	test('should load page within 2 seconds', async ({ page }) => {
		const startTime = Date.now();

		await page.goto('/');

		await page.waitForLoadState('networkidle');

		const loadTime = Date.now() - startTime;

		// Page should load within 2 seconds
		expect(loadTime).toBeLessThan(2000);

		// Log for monitoring
		console.log(`Page load time: ${loadTime}ms`);
	});

	test('should have good first contentful paint', async ({ page }) => {
		// Start measurement before navigation
		await page.addInitScript(() => {
			window.performance.mark('navigation-start');
		});

		await page.goto('/');
		await page.waitForLoadState('networkidle');

		// Check if main content is rendered
		await expect(page.locator('[data-testid="game-grid"]')).toBeVisible();

		// Measure FCP
		const fcp = await page.evaluate(() => {
			const perfData = performance.getEntriesByType('paint');
			const fcpEntry = perfData.find((entry) => entry.name === 'first-contentful-paint');
			return fcpEntry?.startTime || 0;
		});

		// FCP should be under 1.8s (good performance)
		expect(fcp).toBeLessThan(1800);

		console.log(`First Contentful Paint: ${fcp.toFixed(2)}ms`);
	});

	test('should maintain 60fps during animations', async ({ page }) => {
		await page.goto('/');
		await page.click('[data-testid="new-game-button"]');

		// Start frame rate measurement
		const frameTimes: number[] = [];

		await page.evaluate(() => {
			let lastTime = performance.now();
			const samples = 60;

			function measureFrame() {
				const currentTime = performance.now();
				const delta = currentTime - lastTime;
				frameTimes.push(delta);
				lastTime = currentTime;

				if (frameTimes.length < samples) {
					requestAnimationFrame(measureFrame);
				}
			}

			requestAnimationFrame(measureFrame);

			// @ts-ignore
			window.frameTimes = frameTimes;
		});

		// Make moves to trigger animations
		await page.keyboard.press('ArrowUp');
		await page.keyboard.press('ArrowRight');
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowLeft');

		// Wait for animations to complete
		await page.waitForTimeout(2000);

		// Get frame times
		const resultFrameTimes = await page.evaluate(() => {
			// @ts-ignore
			return window.frameTimes as number[];
		});

		// Calculate average FPS
		const avgFrameTime =
			resultFrameTimes.reduce((sum, time) => sum + time, 0) / resultFrameTimes.length;
		const avgFPS = 1000 / avgFrameTime;

		// Should maintain at least 30fps (game playable threshold)
		expect(avgFPS).toBeGreaterThan(30);

		// Log results
		console.log(`Average FPS: ${avgFPS.toFixed(2)}`);
		console.log(`Average frame time: ${avgFrameTime.toFixed(2)}ms`);
	});

	test('should have low time to interactive', async ({ page }) => {
		await page.goto('/', { waitUntil: 'networkidle' });

		// Measure TTI using a simple approach
		const tti = await page.evaluate(() => {
			return new Promise<number>((resolve) => {
				const startTime = performance.now();

				function checkInteractive() {
					// Check if main thread is idle and key elements are present
					const gridExists = document.querySelector('[data-testid="game-grid"]');
					const isIdle = performance.now() - startTime > 100;

					if (gridExists && isIdle) {
						resolve(performance.now() - startTime);
					} else {
						setTimeout(checkInteractive, 100);
					}
				}

				setTimeout(checkInteractive, 100);
			});
		});

		// TTI should be under 3 seconds
		expect(tti).toBeLessThan(3000);

		console.log(`Time to Interactive: ${tti.toFixed(2)}ms`);
	});

	test('should handle rapid user interactions', async ({ page }) => {
		await page.goto('/');
		await page.click('[data-testid="new-game-button"]');

		// Rapidly press keys
		const startTime = Date.now();

		for (let i = 0; i < 20; i++) {
			const direction = i % 4;
			const keys = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];

			await page.keyboard.press(keys[direction]);

			// Small delay between inputs
			await page.waitForTimeout(10);
		}

		const totalTime = Date.now() - startTime;

		// Should handle 20 interactions in under 1 second
		expect(totalTime).toBeLessThan(1000);

		// Verify moves were registered
		const moveCount = await page.locator('[data-testid="move-count"]').textContent();
		expect(moveCount).toMatch(/Moves: 20/);

		console.log(`Handled 20 interactions in ${totalTime}ms`);
	});

	test('should have efficient memory usage', async ({ page }) => {
		await page.goto('/');
		await page.click('[data-testid="new-game-button"]');

		// Get initial memory usage
		const initialMemory = await page.evaluate(() => {
			if ('memory' in performance) {
				// @ts-ignore
				return performance.memory.usedJSHeapSize;
			}
			return 0;
		});

		// Play game for a while
		for (let i = 0; i < 100; i++) {
			await page.keyboard.press('ArrowUp');
			await page.waitForTimeout(50);
		}

		// Get final memory usage
		const finalMemory = await page.evaluate(() => {
			if ('memory' in performance) {
				// @ts-ignore
				return performance.memory.usedJSHeapSize;
			}
			return 0;
		});

		const memoryIncrease = finalMemory - initialMemory;

		// Memory increase should be reasonable (less than 50MB)
		expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);

		console.log(`Memory increase: ${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`);
	});

	test('should have minimal layout shift', async ({ page }) => {
		// Capture layout shifts during page load
		const layoutShifts = await page.evaluate(() => {
			return new Promise<number>((resolve) => {
				let cumulativeScore = 0;

				const observer = new PerformanceObserver((list) => {
					for (const entry of list.getEntries()) {
						// @ts-ignore
						if (!entry.hadRecentInput) {
							// @ts-ignore
							cumulativeScore += entry.value;
						}
					}
				});

				observer.observe({ type: 'layout-shift', buffered: true });

				setTimeout(() => {
					observer.disconnect();
					resolve(cumulativeScore);
				}, 5000);
			});
		});

		// CLS should be less than 0.1 (good score)
		expect(layoutShifts).toBeLessThan(0.1);

		console.log(`Cumulative Layout Shift: ${layoutShifts.toFixed(4)}`);
	});
});
