/**
 * One-time mic permission grant page.
 *
 * Opened in a normal tab (not the side panel / offscreen doc, which can't show
 * a permission prompt). getUserMedia here triggers Chrome's prompt; granting it
 * persists permission for the extension origin, so the offscreen capture works
 * thereafter.
 */
import { PRODUCT_NAME } from './branding';

const statusEl = document.getElementById('status')!;

async function grant(): Promise<void> {
  statusEl.textContent = 'Requesting…';
  statusEl.className = '';
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    s.getTracks().forEach(t => t.stop());
    // ALLOY: emitted JS receives the same build-selected identity as the permission HTML.
    statusEl.textContent = `Microphone enabled. Go back to the ${PRODUCT_NAME} panel and press Start.`;
    statusEl.className = 'ok';
  } catch (err: any) {
    statusEl.textContent = `Permission ${err.name === 'NotAllowedError' ? 'denied' : 'failed'}: ${err.name}. `
      + 'Click Enable again, or allow the mic in the address bar.';
    statusEl.className = 'err';
  }
}

document.getElementById('grant')!.addEventListener('click', grant);
grant();
