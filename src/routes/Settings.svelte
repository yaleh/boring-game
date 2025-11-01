<script lang="ts">
  function goBack() {
    window.dispatchEvent(new CustomEvent('navigate', { detail: { route: 'menu' } }));
  }
</script>

<div class="settings">
  <div class="header">
    <button on:click={goBack} class="back-btn">← Back</button>
    <h2>Settings</h2>
  </div>

  <div class="content">
    <section>
      <h3>Game Settings</h3>
      <p>Configure your game preferences here.</p>
    </section>

    <section>
      <h3>Audio</h3>
      <p>Adjust sound settings.</p>
    </section>

    <section>
      <h3>Graphics</h3>
      <p>Adjust visual settings.</p>
    </section>
  </div>
</div>

<style>
  .settings {
    padding: 2rem;
    min-height: 100vh;
  }

  .header {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-bottom: 2rem;
  }

  .back-btn {
    padding: 0.5rem 1rem;
    background: #f0f0f0;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }

  .back-btn:hover {
    background: #e0e0e0;
  }

  h2 {
    margin: 0;
    color: #333;
  }

  .content {
    max-width: 600px;
    margin: 0 auto;
  }

  section {
    background: white;
    padding: 1.5rem;
    margin-bottom: 1rem;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  h3 {
    margin-top: 0;
    color: #007bff;
  }
</style>
