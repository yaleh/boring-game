<script lang="ts">
  /**
   * SettingsMenu Component - Game settings menu
   * Part of Iteration 3.6: UI/UX Polish & Menu Systems
   */

  import { settings } from '@svelte-bridge/GameEngineBridge';
  import { createEventDispatcher, onMount } from 'svelte';

  export let isMobile: boolean = false;
  export let highContrast: boolean = false;
  export let reducedMotion: boolean = false;
  export let modal: boolean = false;
  export let showShortcuts: boolean = false;
  export let printMode: boolean = false;

  const dispatch = createEventDispatcher();

  // Reactive settings from store
  let currentSettings = {
    audio: { master: 0.8, sfx: 0.7, music: 0.6 },
    visual: { theme: 'default', particleEffects: true, animations: true },
    accessibility: { highContrast: false, reducedMotion: false, screenReader: false }
  };

  // Subscribe to settings store
  const unsubscribe = settings.subscribe(value => {
    if (value) {
      currentSettings = value;
    }
  });

  // Cleanup subscription on destroy
  import { onDestroy } from 'svelte';
  onDestroy(() => {
    unsubscribe();
  });

  // Local state
  let masterVolume = 80;
  let sfxVolume = 70;
  let musicVolume = 60;
  let particleToggle = true;
  let animationsToggle = true;
  let highContrastToggle = false;
  let reducedMotionToggle = false;
  let screenReaderToggle = false;
  let selectedTheme = 'default';

  // Initialize from settings
  onMount(() => {
    if (currentSettings.audio) {
      masterVolume = Math.round(currentSettings.audio.master * 100);
      sfxVolume = Math.round(currentSettings.audio.sfx * 100);
      musicVolume = Math.round(currentSettings.audio.music * 100);
    }
    if (currentSettings.visual) {
      selectedTheme = currentSettings.visual.theme;
      particleToggle = currentSettings.visual.particleEffects;
      animationsToggle = currentSettings.visual.animations;
    }
    if (currentSettings.accessibility) {
      highContrastToggle = currentSettings.accessibility.highContrast;
      reducedMotionToggle = currentSettings.accessibility.reducedMotion;
      screenReaderToggle = currentSettings.accessibility.screenReader;
    }

    // Focus back button on mount for accessibility
    const backButton = document.getElementById('back-button');
    backButton?.focus();
  });

  // Handle back button click
  function handleBack(): void {
    dispatch('back');
  }

  // Handle escape key
  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      handleBack();
    }
  }

  // Audio settings handlers
  function updateMasterVolume(value: number): void {
    masterVolume = value;
    updateSettings('audio', { master: value / 100 });
  }

  function updateSfxVolume(value: number): void {
    sfxVolume = value;
    updateSettings('audio', { sfx: value / 100 });
  }

  function updateMusicVolume(value: number): void {
    musicVolume = value;
    updateSettings('audio', { music: value / 100 });
  }

  function toggleMute(): void {
    const isMuted = masterVolume === 0;
    if (isMuted) {
      updateMasterVolume(80);
    } else {
      updateMasterVolume(0);
    }
  }

  // Visual settings handlers
  function updateTheme(theme: string): void {
    selectedTheme = theme;
    updateSettings('visual', { theme });
  }

  function toggleParticles(): void {
    particleToggle = !particleToggle;
    updateSettings('visual', { particleEffects: particleToggle });
  }

  function toggleAnimations(): void {
    animationsToggle = !animationsToggle;
    updateSettings('visual', { animations: animationsToggle });
  }

  // Accessibility settings handlers
  function toggleHighContrast(): void {
    highContrastToggle = !highContrastToggle;
    updateSettings('accessibility', { highContrast: highContrastToggle });
  }

  function toggleReducedMotion(): void {
    reducedMotionToggle = !reducedMotionToggle;
    updateSettings('accessibility', { reducedMotion: reducedMotionToggle });
  }

  function toggleScreenReader(): void {
    screenReaderToggle = !screenReaderToggle;
    updateSettings('accessibility', { screenReader: screenReaderToggle });
  }

  // Update settings in store
  function updateSettings(category: string, updates: any): void {
    const newSettings = {
      ...currentSettings,
      [category]: {
        ...currentSettings[category],
        ...updates
      }
    };
    settings.update(() => newSettings);
    currentSettings = newSettings;

    // Announce change to screen readers
    const announcer = document.getElementById('announcer');
    if (announcer) {
      announcer.textContent = `${category} setting updated`;
    }
  }

  // Reset to defaults
  function resetToDefaults(): void {
    masterVolume = 80;
    sfxVolume = 70;
    musicVolume = 60;
    selectedTheme = 'default';
    particleToggle = true;
    animationsToggle = true;
    highContrastToggle = false;
    reducedMotionToggle = false;
    screenReaderToggle = false;

    const defaultSettings = {
      audio: { master: 0.8, sfx: 0.7, music: 0.6 },
      visual: { theme: 'default', particleEffects: true, animations: true },
      accessibility: { highContrast: false, reducedMotion: false, screenReader: false }
    };

    settings.set(defaultSettings);
    currentSettings = defaultSettings;

    // Announce reset to screen readers
    const announcer = document.getElementById('announcer');
    if (announcer) {
      announcer.textContent = 'Settings reset to defaults';
    }
  }

  // Format volume as percentage
  function formatVolume(value: number): string {
    return `${value}%`;
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<div
  class="settings-menu"
  data-testid="settings-content"
  class:mobile={isMobile}
  class:high-contrast={highContrast || highContrastToggle}
  class:print-mode={printMode}
  role="dialog"
  aria-modal="true"
  aria-labelledby="settings-title"
>
  <!-- Screen reader announcements -->
  <div
    id="announcer"
    class="sr-only"
    aria-live="polite"
    aria-atomic="true"
  ></div>

  <!-- Skip to content link for accessibility -->
  <a
    href="#settings-main"
    id="skip-to-content"
    class="skip-link sr-only"
  >
    Skip to settings
  </a>

  <div class="settings-container" id="settings-main">
    <header class="settings-header">
      <button
        id="back-button"
        class="back-button"
        on:click={handleBack}
        aria-label="Back to menu"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
        </svg>
      </button>
      <h1 id="settings-title" class="settings-title">Settings</h1>
    </header>

    <!-- Audio Settings -->
    <section class="settings-section" data-testid="section-audio" aria-labelledby="audio-title">
      <h2 id="audio-title" class="section-title">Audio</h2>

      <div class="setting-item">
        <label for="slider-master-volume" class="setting-label">
          Master Volume
        </label>
        <div class="setting-control">
          <input
            id="slider-master-volume"
            data-testid="slider-master-volume"
            type="range"
            min="0"
            max="100"
            bind:value={masterVolume}
            on:input={(e) => updateMasterVolume(parseInt(e.target.value))}
            aria-label="Master Volume"
            aria-describedby="desc-master-volume"
          />
          <span id="desc-master-volume" class="setting-value" data-testid="value-master-volume">
            {formatVolume(masterVolume)}
          </span>
        </div>
      </div>

      <div class="setting-item">
        <label for="slider-sfx-volume" class="setting-label">
          Sound Effects
        </label>
        <div class="setting-control">
          <input
            id="slider-sfx-volume"
            data-testid="slider-sfx-volume"
            type="range"
            min="0"
            max="100"
            bind:value={sfxVolume}
            on:input={(e) => updateSfxVolume(parseInt(e.target.value))}
            aria-label="Sound Effects Volume"
          />
          <span class="setting-value" data-testid="value-sfx-volume">
            {formatVolume(sfxVolume)}
          </span>
        </div>
      </div>

      <div class="setting-item">
        <label for="slider-music-volume" class="setting-label">
          Music Volume
        </label>
        <div class="setting-control">
          <input
            id="slider-music-volume"
            data-testid="slider-music-volume"
            type="range"
            min="0"
            max="100"
            bind:value={musicVolume}
            on:input={(e) => updateMusicVolume(parseInt(e.target.value))}
            aria-label="Music Volume"
          />
          <span class="setting-value" data-testid="value-music-volume">
            {formatVolume(musicVolume)}
          </span>
        </div>
      </div>

      <div class="setting-item">
        <button
          id="button-mute-all"
          data-testid="button-mute-all"
          class="control-button"
          on:click={toggleMute}
          aria-label={masterVolume > 0 ? 'Mute all audio' : 'Unmute all audio'}
          aria-pressed={masterVolume === 0}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
          </svg>
          {masterVolume > 0 ? 'Mute' : 'Unmute'}
        </button>
      </div>
    </section>

    <!-- Visual Settings -->
    <section class="settings-section" data-testid="section-visual" aria-labelledby="visual-title">
      <h2 id="visual-title" class="section-title">Visual</h2>

      <div class="setting-item">
        <label for="select-theme" class="setting-label">Theme</label>
        <select
          id="select-theme"
          data-testid="select-theme"
          bind:value={selectedTheme}
          on:change={(e) => updateTheme(e.target.value)}
          aria-label="Theme"
        >
          <option value="default">Default</option>
          <option value="dark">Dark</option>
          <option value="light">Light</option>
          <option value="auto">Auto</option>
        </select>
      </div>

      <div class="setting-item">
        <div class="setting-label" id="desc-particles">Particle Effects</div>
        <div class="setting-control">
          <button
            id="toggle-particles"
            data-testid="toggle-particles"
            class="toggle-button"
            on:click={toggleParticles}
            role="switch"
            aria-checked={particleToggle}
            aria-labelledby="desc-particles"
          >
            <span class="toggle-slider" class:active={particleToggle}></span>
          </button>
        </div>
      </div>

      <div class="setting-item">
        <div class="setting-label" id="desc-animations">Animations</div>
        <div class="setting-control">
          <button
            id="toggle-animations"
            data-testid="toggle-animations"
            class="toggle-button"
            on:click={toggleAnimations}
            role="switch"
            aria-checked={animationsToggle}
            aria-labelledby="desc-animations"
          >
            <span class="toggle-slider" class:active={animationsToggle}></span>
          </button>
        </div>
      </div>
    </section>

    <!-- Accessibility Settings -->
    <section class="settings-section" data-testid="section-accessibility" aria-labelledby="accessibility-title">
      <h2 id="accessibility-title" class="section-title">Accessibility</h2>

      <div class="setting-item">
        <div class="setting-label" id="desc-high-contrast">High Contrast</div>
        <p class="setting-description" id="desc-high-contrast-desc">
          Increases color contrast for better visibility
        </p>
        <div class="setting-control">
          <button
            id="toggle-high-contrast"
            data-testid="toggle-high-contrast"
            class="toggle-button"
            on:click={toggleHighContrast}
            role="switch"
            aria-checked={highContrastToggle}
            aria-labelledby="desc-high-contrast"
          >
            <span class="toggle-slider" class:active={highContrastToggle}></span>
          </button>
        </div>
      </div>

      <div class="setting-item">
        <div class="setting-label" id="desc-reduced-motion">Reduced Motion</div>
        <div class="setting-control">
          <button
            id="toggle-reduced-motion"
            data-testid="toggle-reduced-motion"
            class="toggle-button"
            on:click={toggleReducedMotion}
            role="switch"
            aria-checked={reducedMotionToggle}
            aria-labelledby="desc-reduced-motion"
          >
            <span class="toggle-slider" class:active={reducedMotionToggle}></span>
          </button>
        </div>
      </div>

      <div class="setting-item">
        <div class="setting-label" id="desc-screen-reader">Screen Reader Support</div>
        <div class="setting-control">
          <button
            id="toggle-screen-reader"
            data-testid="toggle-screen-reader"
            class="toggle-button"
            on:click={toggleScreenReader}
            role="switch"
            aria-checked={screenReaderToggle}
            aria-labelledby="desc-screen-reader"
          >
            <span class="toggle-slider" class:active={screenReaderToggle}></span>
          </button>
        </div>
      </div>
    </section>

    <!-- Actions -->
    <footer class="settings-footer">
      <button
        id="button-reset-defaults"
        data-testid="button-reset-defaults"
        class="control-button secondary"
        on:click={resetToDefaults}
      >
        Reset to Defaults
      </button>
    </footer>
  </div>
</div>

<style>
  .settings-menu {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    background: var(--menu-bg, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
    padding: var(--menu-padding, 1rem);
    font-family: var(--font-family, system-ui, -apple-system, sans-serif);
  }

  .settings-container {
    background: var(--content-bg, rgba(255, 255, 255, 0.98));
    border-radius: 16px;
    padding: 2rem;
    max-width: 700px;
    width: 100%;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
    max-height: 90vh;
    overflow-y: auto;
  }

  .settings-header {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-bottom: 2rem;
  }

  .back-button {
    background: transparent;
    border: none;
    padding: 0.5rem;
    border-radius: 8px;
    cursor: pointer;
    color: var(--text-color, #333);
    transition: background-color 0.2s;
  }

  .back-button:hover {
    background: var(--hover-bg, rgba(0, 0, 0, 0.05));
  }

  .back-button:focus-visible {
    outline: 2px solid var(--focus-color, #667eea);
    outline-offset: 2px;
  }

  .settings-title {
    margin: 0;
    font-size: 2rem;
    font-weight: 700;
    color: var(--text-color, #333);
  }

  .settings-section {
    margin-bottom: 2.5rem;
    padding-bottom: 2rem;
    border-bottom: 1px solid var(--border-color, rgba(0, 0, 0, 0.1));
  }

  .settings-section:last-of-type {
    border-bottom: none;
    margin-bottom: 1rem;
  }

  .section-title {
    margin: 0 0 1.5rem 0;
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--heading-color, #333);
  }

  .setting-item {
    margin-bottom: 1.5rem;
  }

  .setting-label {
    display: block;
    margin-bottom: 0.5rem;
    font-weight: 500;
    color: var(--text-color, #333);
  }

  .setting-description {
    margin: 0.25rem 0 0.75rem 0;
    font-size: 0.875rem;
    color: var(--text-muted, #666);
  }

  .setting-control {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  input[type="range"] {
    flex: 1;
    height: 6px;
    border-radius: 3px;
    background: var(--slider-bg, #ddd);
    outline: none;
    -webkit-appearance: none;
  }

  input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--slider-thumb, #667eea);
    cursor: pointer;
    transition: transform 0.2s;
  }

  input[type="range"]::-webkit-slider-thumb:hover {
    transform: scale(1.1);
  }

  input[type="range"]::-moz-range-thumb {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--slider-thumb, #667eea);
    cursor: pointer;
    border: none;
  }

  select {
    flex: 1;
    padding: 0.5rem 1rem;
    border: 1px solid var(--input-border, #ccc);
    border-radius: 8px;
    font-size: 1rem;
    background: var(--input-bg, white);
    color: var(--text-color, #333);
    cursor: pointer;
  }

  select:focus-visible {
    outline: 2px solid var(--focus-color, #667eea);
    outline-offset: 2px;
  }

  .setting-value {
    min-width: 50px;
    text-align: right;
    font-weight: 600;
    color: var(--text-color, #333);
  }

  .toggle-button {
    background: transparent;
    border: none;
    padding: 0;
    cursor: pointer;
    position: relative;
    width: 48px;
    height: 24px;
  }

  .toggle-slider {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: var(--toggle-bg, #ccc);
    border-radius: 12px;
    transition: background-color 0.2s;
  }

  .toggle-slider::before {
    content: '';
    position: absolute;
    width: 20px;
    height: 20px;
    top: 2px;
    left: 2px;
    background: white;
    border-radius: 50%;
    transition: transform 0.2s;
  }

  .toggle-slider.active {
    background: var(--toggle-active, #667eea);
  }

  .toggle-slider.active::before {
    transform: translateX(24px);
  }

  .toggle-button:focus-visible {
    outline: 2px solid var(--focus-color, #667eea);
    outline-offset: 4px;
  }

  .control-button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.75rem 1.5rem;
    border: none;
    border-radius: 8px;
    font-size: 1rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
    background: var(--button-bg, #667eea);
    color: var(--button-color, white);
  }

  .control-button:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
  }

  .control-button:focus-visible {
    outline: 2px solid var(--focus-color, #667eea);
    outline-offset: 2px;
  }

  .control-button.secondary {
    background: var(--button-secondary-bg, #f0f0f0);
    color: var(--button-secondary-color, #333);
  }

  .settings-footer {
    display: flex;
    justify-content: center;
    gap: 1rem;
    margin-top: 2rem;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }

  .skip-link {
    position: absolute;
    top: -40px;
    left: 0;
    background: var(--focus-color, #667eea);
    color: white;
    padding: 0.5rem 1rem;
    border-radius: 0 0 4px 0;
    text-decoration: none;
    font-weight: 500;
  }

  .skip-link:focus {
    top: 0;
  }

  /* Mobile styles */
  @media (max-width: 768px) {
    .settings-container {
      padding: 1.5rem;
    }

    .settings-title {
      font-size: 1.75rem;
    }

    .settings-section {
      margin-bottom: 2rem;
    }

    .setting-control {
      gap: 0.75rem;
    }

    input[type="range"] {
      min-height: 44px;
    }

    .toggle-button {
      width: 52px;
      height: 28px;
    }

    .toggle-slider::before {
      width: 24px;
      height: 24px;
    }

    .toggle-slider.active::before {
      transform: translateX(24px);
    }

    .control-button {
      padding: 0.875rem 1.5rem;
      font-size: 0.875rem;
    }
  }

  @media (max-width: 480px) {
    .settings-menu {
      padding: 0.5rem;
    }

    .settings-container {
      padding: 1rem;
    }

    .settings-title {
      font-size: 1.5rem;
    }

    .section-title {
      font-size: 1.125rem;
    }
  }

  /* High contrast mode */
  @media (prefers-contrast: high) {
    .settings-container {
      border: 3px solid #000;
    }

    .control-button {
      border: 2px solid #000;
    }

    select {
      border: 2px solid #000;
    }
  }

  /* Reduced motion */
  @media (prefers-reduced-motion: reduce) {
    * {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
</style>
