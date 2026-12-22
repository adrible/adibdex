/** Chrome's own install dialog, offered through an event that may fire before any page is ready. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

let installPrompt: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setInstallPrompt(value: InstallPromptEvent | null) {
  installPrompt = value;
  listeners.forEach((listener) => listener());
}

/** Called once at startup: keeps the browser's install offer for the "Usar como app" window. */
export function watchInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    setInstallPrompt(event as InstallPromptEvent);
  });
  window.addEventListener('appinstalled', () => setInstallPrompt(null));
}

export function subscribeInstallPrompt(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const canPromptInstall = () => installPrompt !== null;

export async function promptInstall() {
  const event = installPrompt;
  if (!event) return;
  // The browser accepts each offer only once.
  setInstallPrompt(null);
  await event.prompt();
}

/** True when the site was opened from the home screen icon, full screen. */
export function isInstalledApp(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export type InstallDevice = 'ios' | 'android' | 'desktop';

export function getInstallDevice(): InstallDevice {
  const { userAgent, maxTouchPoints } = navigator;
  if (/android/i.test(userAgent)) return 'android';
  // An iPad introduces itself as a Mac, but no Mac has a touch screen.
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'ios';
  return /macintosh/i.test(userAgent) && maxTouchPoints > 1 ? 'ios' : 'desktop';
}
