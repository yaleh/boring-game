/**
 * AudioControls Tests - TDD approach for audio control system
 * Iteration 3.3: Audio System Implementation
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { AudioControls } from '../AudioControls.js';
import type { AudioSettings } from '../types.js';
import { AUDIO_CONSTANTS } from '../types.js';

describe('AudioControls', () => {
  let audioControls: AudioControls;

  beforeEach(() => {
    audioControls = new AudioControls();
  });

  afterEach(() => {
    // Clean up localStorage
    localStorage.removeItem(AUDIO_CONSTANTS.AUDIO_CACHE_KEY);
  });

  describe('Initialization', () => {
    it('should initialize with default settings', () => {
      const settings = audioControls.getSettings();

      expect(settings.masterVolume).toBe(AUDIO_CONSTANTS.DEFAULT_MASTER_VOLUME);
      expect(settings.sfxVolume).toBe(AUDIO_CONSTANTS.DEFAULT_SFX_VOLUME);
      expect(settings.musicVolume).toBe(AUDIO_CONSTANTS.DEFAULT_MUSIC_VOLUME);
      expect(settings.isMuted).toBe(false);
    });

    it('should load saved settings if available', () => {
      const savedSettings: AudioSettings = {
        masterVolume: 0.5,
        sfxVolume: 0.6,
        musicVolume: 0.7,
        isMuted: false,
        isSFXMuted: false,
        isMusicMuted: false
      };

      localStorage.setItem(
        AUDIO_CONSTANTS.AUDIO_CACHE_KEY,
        JSON.stringify({
          version: AUDIO_CONSTANTS.SETTINGS_VERSION,
          settings: savedSettings
        })
      );

      const newControls = new AudioControls();
      const settings = newControls.getSettings();

      expect(settings.masterVolume).toBe(0.5);
      expect(settings.sfxVolume).toBe(0.6);
      expect(settings.musicVolume).toBe(0.7);
    });
  });

  describe('Volume Controls', () => {
    beforeEach(() => {
      audioControls = new AudioControls();
    });

    it('should set master volume', () => {
      audioControls.setMasterVolume(0.5);

      expect(audioControls.getMasterVolume()).toBe(0.5);
      expect(audioControls.getSettings().masterVolume).toBe(0.5);
    });

    it('should set SFX volume', () => {
      audioControls.setSFXVolume(0.7);

      expect(audioControls.getSFXVolume()).toBe(0.7);
      expect(audioControls.getSettings().sfxVolume).toBe(0.7);
    });

    it('should set music volume', () => {
      audioControls.setMusicVolume(0.3);

      expect(audioControls.getMusicVolume()).toBe(0.3);
      expect(audioControls.getSettings().musicVolume).toBe(0.3);
    });

    it('should enforce volume limits (0.0-1.0)', () => {
      audioControls.setMasterVolume(1.5);
      expect(audioControls.getMasterVolume()).toBeLessThanOrEqual(1.0);

      audioControls.setMasterVolume(-0.1);
      expect(audioControls.getMasterVolume()).toBeGreaterThanOrEqual(0.0);
    });

    it('should round volume to reasonable precision', () => {
      audioControls.setMasterVolume(0.333333);

      expect(audioControls.getMasterVolume()).toBeCloseTo(0.333333, 2);
    });

    it('should provide effective volume calculation', () => {
      audioControls.setMasterVolume(0.5);
      audioControls.setSFXVolume(0.8);

      const effectiveSFX = audioControls.getEffectiveSFXVolume();
      expect(effectiveSFX).toBe(0.4); // 0.5 * 0.8

      audioControls.setMusicVolume(0.6);
      const effectiveMusic = audioControls.getEffectiveMusicVolume();
      expect(effectiveMusic).toBe(0.3); // 0.5 * 0.6
    });

    it('should respect mute when calculating effective volume', () => {
      audioControls.setMasterVolume(0.8);
      audioControls.setSFXVolume(0.7);
      audioControls.setSFXMuted(true);

      const effectiveSFX = audioControls.getEffectiveSFXVolume();
      expect(effectiveSFX).toBe(0.0);

      audioControls.setMusicMuted(true);
      const effectiveMusic = audioControls.getEffectiveMusicVolume();
      expect(effectiveMusic).toBe(0.0);
    });
  });

  describe('Mute Functionality', () => {
    beforeEach(() => {
      audioControls = new AudioControls();
    });

    it('should toggle master mute', () => {
      audioControls.setMuted(true);
      expect(audioControls.isMuted()).toBe(true);

      audioControls.setMuted(false);
      expect(audioControls.isMuted()).toBe(false);
    });

    it('should toggle SFX mute', () => {
      audioControls.setSFXMuted(true);
      expect(audioControls.isSFXMuted()).toBe(true);

      audioControls.setSFXMuted(false);
      expect(audioControls.isSFXMuted()).toBe(false);
    });

    it('should toggle music mute', () => {
      audioControls.setMusicMuted(true);
      expect(audioControls.isMusicMuted()).toBe(true);

      audioControls.setMusicMuted(false);
      expect(audioControls.isMusicMuted()).toBe(false);
    });

    it('should preserve volume settings when muting', () => {
      audioControls.setMasterVolume(0.5);
      audioControls.setSFXVolume(0.7);
      audioControls.setMusicVolume(0.3);

      audioControls.setMuted(true);
      audioControls.setMuted(false);

      expect(audioControls.getMasterVolume()).toBe(0.5);
      expect(audioControls.getSFXVolume()).toBe(0.7);
      expect(audioControls.getMusicVolume()).toBe(0.3);
    });

    it('should toggle all mutes simultaneously', () => {
      audioControls.setMuted(true);
      expect(audioControls.isMuted()).toBe(true);

      audioControls.setMuted(false);
      expect(audioControls.isMuted()).toBe(false);
    });
  });

  describe('Persistence', () => {
    it('should save settings to localStorage', () => {
      audioControls.setMasterVolume(0.5);
      audioControls.setSFXVolume(0.7);
      audioControls.setMusicVolume(0.3);
      audioControls.setMuted(true);

      audioControls.saveSettings();

      const saved = localStorage.getItem(AUDIO_CONSTANTS.AUDIO_CACHE_KEY);
      expect(saved).toBeDefined();

      const parsed = JSON.parse(saved!);
      expect(parsed.version).toBe(AUDIO_CONSTANTS.SETTINGS_VERSION);
      expect(parsed.settings.masterVolume).toBe(0.5);
      expect(parsed.settings.isMuted).toBe(true);
    });

    it('should load settings from localStorage', () => {
      const settings: AudioSettings = {
        masterVolume: 0.9,
        sfxVolume: 0.8,
        musicVolume: 0.4,
        isMuted: true,
        isSFXMuted: false,
        isMusicMuted: false
      };

      localStorage.setItem(
        AUDIO_CONSTANTS.AUDIO_CACHE_KEY,
        JSON.stringify({
          version: AUDIO_CONSTANTS.SETTINGS_VERSION,
          settings
        })
      );

      const newControls = new AudioControls();
      newControls.loadSettings();

      expect(newControls.getMasterVolume()).toBe(0.9);
      expect(newControls.getSFXVolume()).toBe(0.8);
      expect(newControls.getMusicVolume()).toBe(0.4);
      expect(newControls.isMuted()).toBe(true);
    });

    it('should handle missing localStorage gracefully', () => {
      const newControls = new AudioControls();

      expect(newControls.getMasterVolume()).toBeGreaterThanOrEqual(0);
      expect(newControls.getSettings()).toBeDefined();
    });

    it('should handle corrupted saved data gracefully', () => {
      localStorage.setItem(AUDIO_CONSTANTS.AUDIO_CACHE_KEY, 'invalid-json');

      const newControls = new AudioControls();

      expect(newControls.getMasterVolume()).toBeGreaterThanOrEqual(0);
    });

    it('should handle old settings version gracefully', () => {
      localStorage.setItem(
        AUDIO_CONSTANTS.AUDIO_CACHE_KEY,
        JSON.stringify({
          version: 0, // Old version
          settings: {
            masterVolume: 0.5
          }
        })
      );

      const newControls = new AudioControls();

      // Should use defaults, not old version
      expect(newControls.getMasterVolume()).toBe(AUDIO_CONSTANTS.DEFAULT_MASTER_VOLUME);
    });
  });

  describe('Settings Comparison', () => {
    it('should detect when settings have changed', () => {
      audioControls.setMasterVolume(0.5);

      expect(audioControls.hasSettingsChanged()).toBe(true);
    });

    it('should reset change tracking', () => {
      audioControls.setMasterVolume(0.5);
      expect(audioControls.hasSettingsChanged()).toBe(true);

      audioControls.resetSettingsChanged();
      expect(audioControls.hasSettingsChanged()).toBe(false);
    });

    it('should track multiple changes', () => {
      audioControls.setMasterVolume(0.5);
      audioControls.setSFXVolume(0.7);
      audioControls.setMusicVolume(0.3);

      expect(audioControls.hasSettingsChanged()).toBe(true);
    });
  });

  describe('Settings Reset', () => {
    it('should reset to default settings', () => {
      audioControls.setMasterVolume(0.5);
      audioControls.setSFXVolume(0.7);
      audioControls.setMusicVolume(0.3);
      audioControls.setMuted(true);

      audioControls.resetToDefaults();

      const settings = audioControls.getSettings();

      expect(settings.masterVolume).toBe(AUDIO_CONSTANTS.DEFAULT_MASTER_VOLUME);
      expect(settings.sfxVolume).toBe(AUDIO_CONSTANTS.DEFAULT_SFX_VOLUME);
      expect(settings.musicVolume).toBe(AUDIO_CONSTANTS.DEFAULT_MUSIC_VOLUME);
      expect(settings.isMuted).toBe(false);
    });
  });

  describe('Settings Validation', () => {
    it('should validate volume values', () => {
      expect(audioControls.validateVolume(0.5)).toBe(true);
      expect(audioControls.validateVolume(0.0)).toBe(true);
      expect(audioControls.validateVolume(1.0)).toBe(true);
      expect(audioControls.validateVolume(-0.1)).toBe(false);
      expect(audioControls.validateVolume(1.1)).toBe(false);
    });

    it('should clamp invalid volume values', () => {
      expect(audioControls.clampVolume(-0.1)).toBe(0.0);
      expect(audioControls.clampVolume(1.1)).toBe(1.0);
      expect(audioControls.clampVolume(0.5)).toBe(0.5);
    });
  });

  describe('Event Callbacks', () => {
    it('should notify on volume change', (done) => {
      audioControls.on('volume-changed', (volume: number) => {
        expect(volume).toBe(0.5);
        done();
      });

      audioControls.setMasterVolume(0.5);
    });

    it('should notify on mute change', (done) => {
      audioControls.on('mute-changed', (isMuted: boolean) => {
        expect(isMuted).toBe(true);
        done();
      });

      audioControls.setMuted(true);
    });

    it('should notify on settings saved', (done) => {
      audioControls.on('settings-saved', () => {
        done();
      });

      audioControls.saveSettings();
    });
  });

  describe('Settings Export/Import', () => {
    it('should export settings as JSON', () => {
      audioControls.setMasterVolume(0.5);
      audioControls.setSFXVolume(0.7);

      const exported = audioControls.exportSettings();

      expect(exported).toBeDefined();
      expect(exported.settings).toBeDefined();
      expect(exported.version).toBeDefined();
    });

    it('should import settings from JSON', () => {
      const settings: AudioSettings = {
        masterVolume: 0.9,
        sfxVolume: 0.8,
        musicVolume: 0.6,
        isMuted: false,
        isSFXMuted: false,
        isMusicMuted: false
      };

      audioControls.importSettings({
        version: AUDIO_CONSTANTS.SETTINGS_VERSION,
        settings
      });

      expect(audioControls.getMasterVolume()).toBe(0.9);
      expect(audioControls.getSFXVolume()).toBe(0.8);
    });

    it('should validate imported settings', () => {
      const invalidSettings = {
        version: AUDIO_CONSTANTS.SETTINGS_VERSION,
        settings: {
          masterVolume: -0.5,
          sfxVolume: 1.5,
          musicVolume: 0.6,
          isMuted: false,
          isSFXMuted: false,
          isMusicMuted: false
        }
      };

      audioControls.importSettings(invalidSettings);

      // Should clamp invalid values
      expect(audioControls.getMasterVolume()).toBe(0.0);
      expect(audioControls.getSFXVolume()).toBe(1.0);
    });
  });
});
