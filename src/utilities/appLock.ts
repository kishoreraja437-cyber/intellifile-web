const LOCK_ENABLED_KEY = 'intellifile_app_lock_enabled';
const LOCK_PIN_KEY = 'intellifile_app_lock_pin';
const SESSION_UNLOCKED_KEY = 'intellifile_app_session_unlocked';

export const appLockStorage = {
  isEnabled(): boolean {
    return localStorage.getItem(LOCK_ENABLED_KEY) === 'true' && Boolean(this.getPin());
  },

  getPin(): string | null {
    const pin = localStorage.getItem(LOCK_PIN_KEY);
    return pin && /^\d{4}$/.test(pin) ? pin : null;
  },

  enable(pin: string): void {
    if (!/^\d{4}$/.test(pin)) {
      throw new Error('PIN must be exactly 4 digits.');
    }
    localStorage.setItem(LOCK_PIN_KEY, pin);
    localStorage.setItem(LOCK_ENABLED_KEY, 'true');
    sessionStorage.setItem(SESSION_UNLOCKED_KEY, 'true');
  },

  disable(): void {
    localStorage.setItem(LOCK_ENABLED_KEY, 'false');
    sessionStorage.removeItem(SESSION_UNLOCKED_KEY);
  },

  changePin(newPin: string): void {
    if (!/^\d{4}$/.test(newPin)) {
      throw new Error('PIN must be exactly 4 digits.');
    }
    localStorage.setItem(LOCK_PIN_KEY, newPin);
  },

  isSessionUnlocked(): boolean {
    if (!this.isEnabled()) return true;
    return sessionStorage.getItem(SESSION_UNLOCKED_KEY) === 'true';
  },

  verifyPin(candidate: string): boolean {
    const stored = this.getPin();
    if (!stored) return true;
    const match = candidate === stored;
    if (match) {
      sessionStorage.setItem(SESSION_UNLOCKED_KEY, 'true');
    }
    return match;
  },

  lockNow(): void {
    sessionStorage.removeItem(SESSION_UNLOCKED_KEY);
  },

  clearAll(): void {
    localStorage.removeItem(LOCK_ENABLED_KEY);
    localStorage.removeItem(LOCK_PIN_KEY);
    sessionStorage.removeItem(SESSION_UNLOCKED_KEY);
  },
};
