/**
 * AudioControls - Volume and mute controls with persistence
 * Iteration 3.3: Audio System Implementation
 */

import type { AudioSettings } from './types.js';
import { AUDIO_CONSTANTS } from './types.js';

type VolumeEventType = 'volume-changed' | 'mute-changed' | 'settings-saved';

export class AudioControls {
  private settings: AudioSettings;
  private eventEmitter: EventTarget;
  private hasChanges = false;

  constructor() {
    this.eventEmitter = new EventTarget();
    this.settings = this.getDefaultSettings();
    this.loadSettings();
  }

  /**
   * Get default settings
   */
  private getDefaultSettings(): AudioSettings {
    return {
      masterVolume: AUDIO_CONSTANTS.DEFAULT_MASTER_VOLUME,
      sfxVolume: AUDIO_CONSTANTS.DEFAULT_SFX_VOLUME,
      musicVolume: AUDIO_CONSTANTS.DEFAULT_MUSIC_VOLUME,
      isMuted: false,
      isSFXMuted: false,
      isMusicMuted: false
    };
  }

  /**
   * Load settings from localStorage
   */
  loadSettings(): AudioSettings {
    try {
      const saved = localStorage.getItem(AUDIO_CONSTANTS.AUDIO_CACHE_KEY);

      if (saved) {
        const parsed = JSON.parse(saved);

        // Check version compatibility
        if (parsed.version === AUDIO_CONSTANTS.SETTINGS_VERSION && parsed.settings) {
          // Validate and apply settings
          this.settings = this.validateSettings(parsed.settings);
        } else {
          console.warn('Settings version mismatch or invalid, using defaults');
        }
      }
    } catch (error) {
      console.warn('Failed to load audio settings:', error);
      // Continue with defaults
    }

    return { ...this.settings };
  }

  /**
   * Save settings to localStorage
   */
  async saveSettings(): Promise<void> {
    try {
      const data = {
        version: AUDIO_CONSTANTS.SETTINGS_VERSION,
        settings: this.settings
      };

      localStorage.setItem(AUDIO_CONSTANTS.AUDIO_CACHE_KEY, JSON.stringify(data));
      this.hasChanges = false;
      this.dispatchEvent('settings-saved', {});
    } catch (error) {
      console.error('Failed to save audio settings:', error);
    }
  }

  /**
   * Validate settings object
   */
  private validateSettings(settings: Partial<AudioSettings>): AudioSettings {
    return {
      masterVolume: this.clampVolume(settings.masterVolume ?? AUDIO_CONSTANTS.DEFAULT_MASTER_VOLUME),
      sfxVolume: this.clampVolume(settings.sfxVolume ?? AUDIO_CONSTANTS.DEFAULT_SFX_VOLUME),
      musicVolume: this.clampVolume(settings.musicVolume ?? AUDIO_CONSTANTS.DEFAULT_MUSIC_VOLUME),
      isMuted: settings.isMuted ?? false,
      isSFXMuted: settings.isSFXMuted ?? false,
      isMusicMuted: settings.isMusicMuted ?? false
    };
  }

  /**
   * Clamp volume to valid range
   */
  private clampVolume(volume: number): number {
    if (this.validateVolume(volume)) {
      return Math.round(volume * 100) / 100; // Round to 2 decimal places
    }
    return Math.max(AUDIO_CONSTANTS.MIN_VOLUME, Math.min(AUDIO_CONSTANTS.MAX_VOLUME, volume));
  }

  /**
   * Validate volume value
   */
  validateVolume(volume: number): boolean {
    return volume >= AUDIO_CONSTANTS.MIN_VOLUME && volume <= AUDIO_CONSTANTS.MAX_VOLUME;
  }

  /**
   * Get current settings
   */
  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  /**
   * Get master volume
   */
  getMasterVolume(): number {
    return this.settings.masterVolume;
  }

  /**
   * Set master volume
   */
  setMasterVolume(volume: number): void {
    const clampedVolume = this.clampVolume(volume);
    if (clampedVolume !== this.settings.masterVolume) {
      this.settings.masterVolume = clampedVolume;
      this.hasChanges = true;
      this.dispatchEvent('volume-changed', clampedVolume);
    }
  }

  /**
   * Get SFX volume
   */
  getSFXVolume(): number {
    return this.settings.sfxVolume;
  }

  /**
   * Set SFX volume
   */
  setSFXVolume(volume: number): void {
    const clampedVolume = this.clampVolume(volume);
    if (clampedVolume !== this.settings.sfxVolume) {
      this.settings.sfxVolume = clampedVolume;
      this.hasChanges = true;
      this.dispatchEvent('volume-changed', clampedVolume);
    }
  }

  /**
   * Get music volume
   */
  getMusicVolume(): number {
    return this.settings.musicVolume;
  }

  /**
   * Set music volume
   */
  setMusicVolume(volume: number): void {
    const clampedVolume = this.clampVolume(volume);
    if (clampedVolume !== this.settings.musicVolume) {
      this.settings.musicVolume = clampedVolume;
      this.hasChanges = true;
      this.dispatchEvent('volume-changed', clampedVolume);
    }
  }

  /**
   * Get mute state
   */
  isMuted(): boolean {
    return this.settings.isMuted;
  }

  /**
   * Set mute state
   */
  setMuted(muted: boolean): void {
    if (muted !== this.settings.isMuted) {
      this.settings.isMuted = muted;
      this.hasChanges = true;
      this.dispatchEvent('mute-changed', muted);
    }
  }

  /**
   * Get SFX mute state
   */
  isSFXMuted(): boolean {
    return this.settings.isSFXMuted;
  }

  /**
   * Set SFX mute state
   */
  setSFXMuted(muted: boolean): void {
    if (muted !== this.settings.isSFXMuted) {
      this.settings.isSFXMuted = muted;
      this.hasChanges = true;
      this.dispatchEvent('mute-changed', muted);
    }
  }

  /**
   * Get music mute state
   */
  isMusicMuted(): boolean {
    return this.settings.isMusicMuted;
  }

  /**
   * Set music mute state
   */
  setMusicMuted(muted: boolean): void {
    if (muted !== this.settings.isMusicMuted) {
      this.settings.isMusicMuted = muted;
      this.hasChanges = true;
      this.dispatchEvent('mute-changed', muted);
    }
  }

  /**
   * Get effective SFX volume (master * sfx)
   */
  getEffectiveSFXVolume(): number {
    const master = this.settings.isMuted ? 0 : this.settings.masterVolume;
    const sfx = this.settings.isSFXMuted ? 0 : this.settings.sfxVolume;
    return master * sfx;
  }

  /**
   * Get effective music volume (master * music)
   */
  getEffectiveMusicVolume(): number {
    const master = this.settings.isMuted ? 0 : this.settings.masterVolume;
    const music = this.settings.isMusicMuted ? 0 : this.settings.musicVolume;
    return master * music;
  }

  /**
   * Toggle mute state
   */
  toggleMute(): boolean {
    const newMuteState = !this.settings.isMuted;
    this.setMuted(newMuteState);
    return newMuteState;
  }

  /**
   * Check if settings have changed
   */
  hasSettingsChanged(): boolean {
    return this.hasChanges;
  }

  /**
   * Reset change tracking
   */
  resetSettingsChanged(): void {
    this.hasChanges = false;
  }

  /**
   * Reset to default settings
   */
  resetToDefaults(): void {
    const defaults = this.getDefaultSettings();
    this.settings = defaults;
    this.hasChanges = true;
    this.dispatchEvent('volume-changed', defaults.masterVolume);
    this.dispatchEvent('mute-changed', defaults.isMuted);
  }

  /**
   * Export settings as JSON
   */
  exportSettings() {
    return {
      version: AUDIO_CONSTANTS.SETTINGS_VERSION,
      settings: this.getSettings()
    };
  }

  /**
   * Import settings from JSON
   */
  importSettings(data: { version: number; settings: Partial<AudioSettings> }): void {
    // Validate version
    if (data.version !== AUDIO_CONSTANTS.SETTINGS_VERSION) {
      console.warn('Settings version mismatch:', data.version, '!=', AUDIO_CONSTANTS.SETTINGS_VERSION);
      return;
    }

    // Validate and apply settings
    const validatedSettings = this.validateSettings(data.settings);
    this.settings = validatedSettings;
    this.hasChanges = true;

    this.dispatchEvent('volume-changed', validatedSettings.masterVolume);
    this.dispatchEvent('mute-changed', validatedSettings.isMuted);
  }

  /**
   * Event listener support
   */
  on(eventType: VolumeEventType, callback: (...args: any[]) => void): void {
    this.eventEmitter.addEventListener(eventType, ((event: CustomEvent) => {
      callback(event.detail);
    }) as EventListener);
  }

  off(eventType: VolumeEventType, callback: (...args: any[]) => void): void {
    this.eventEmitter.removeEventListener(eventType, ((event: CustomEvent) => {
      callback(event.detail);
    }) as EventListener);
  }

  /**
   * Dispatch custom event
   */
  private dispatchEvent(type: VolumeEventType, detail: any): void {
    const event = new CustomEvent(type, { detail });
    this.eventEmitter.dispatchEvent(event);
  }
}
