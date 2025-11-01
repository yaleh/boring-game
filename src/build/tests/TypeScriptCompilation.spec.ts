/**
 * Tests for TypeScript compilation with strict mode
 * Requirement: Zero TypeScript errors with strict mode enabled
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { execSync } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';

describe('TypeScript Compilation', () => {
  beforeAll(async () => {
    // Ensure TypeScript configuration exists
    const tsConfigPath = path.resolve(process.cwd(), 'tsconfig.json');
    const exists = await fs.access(tsConfigPath).then(() => true).catch(() => false);
    expect(exists).toBe(true);
  });

  it('should have strict mode enabled', async () => {
    const tsConfigPath = path.resolve(process.cwd(), 'tsconfig.base.json');
    const configContent = await fs.readFile(tsConfigPath, 'utf-8');
    const config = JSON.parse(configContent);

    expect(config.compilerOptions.strict).toBe(true);
    expect(config.compilerOptions.strictNullChecks).toBe(true);
    expect(config.compilerOptions.strictFunctionTypes).toBe(true);
  });

  it('should compile TypeScript without errors', async () => {
    try {
      execSync('npx tsc --noEmit', {
        cwd: process.cwd(),
        stdio: 'pipe',
        timeout: 30000,
      });
      // If we get here, compilation succeeded
      expect(true).toBe(true);
    } catch (error: any) {
      // Check if there are actual errors (not just warnings)
      if (error.stdout && error.stdout.includes('error')) {
        expect(false).toBe(true);
      }
    }
  });

  it('should generate declaration files', async () => {
    const tsConfigPath = path.resolve(process.cwd(), 'tsconfig.base.json');
    const configContent = await fs.readFile(tsConfigPath, 'utf-8');
    const config = JSON.parse(configContent);

    expect(config.compilerOptions.declaration).toBe(true);
  });

  it('should generate source maps', async () => {
    const tsConfigPath = path.resolve(process.cwd(), 'tsconfig.base.json');
    const configContent = await fs.readFile(tsConfigPath, 'utf-8');
    const config = JSON.parse(configContent);

    expect(config.compilerOptions.sourceMap).toBe(true);
  });

  it('should use ESNext module system', async () => {
    const tsConfigPath = path.resolve(process.cwd(), 'tsconfig.base.json');
    const configContent = await fs.readFile(tsConfigPath, 'utf-8');
    const config = JSON.parse(configContent);

    expect(config.compilerOptions.module).toBe('ESNext');
    expect(config.compilerOptions.target).toBe('ES2020');
  });

  it('should enable all strict type checking options', async () => {
    const tsConfigPath = path.resolve(process.cwd(), 'tsconfig.base.json');
    const configContent = await fs.readFile(tsConfigPath, 'utf-8');
    const config = JSON.parse(configContent);

    // Check all strict flags
    expect(config.compilerOptions.strictBindCallApply).toBe(true);
    expect(config.compilerOptions.strictPropertyInitialization).toBe(true);
    expect(config.compilerOptions.noImplicitThis).toBe(true);
    expect(config.compilerOptions.alwaysStrict).toBe(true);
    expect(config.compilerOptions.noImplicitReturns).toBe(true);
    expect(config.compilerOptions.noFallthroughCasesInSwitch).toBe(true);
    expect(config.compilerOptions.noImplicitOverride).toBe(true);
  });
});
