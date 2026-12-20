import { createAuthClient } from '@neon/auth';
import { mountV3Motion } from '../apps/web/vaos-v3-motion.mjs';

const form = document.querySelector('#signup');
const status = document.querySelector('#status');

async function initialize() {
  const config = await fetch('/api/email-signup/config', { cache: 'no-store' });
  if (!config.ok) throw new Error('Signup unavailable');
  const { authUrl } = await config.json();
  const auth = createAuthClient(authUrl);

  async function showCurrentUser() {
    const { data, error } = await auth.getSession();
    if (error) throw new Error('Session unavailable');
    if (!data?.user) return false;
    form.hidden = true;
    status.textContent = 'Signed in as ' + data.user.email;
    return true;
  }

  if (await showCurrentUser()) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    const { name, email, password } = Object.fromEntries(new FormData(form));
    button.disabled = true;
    status.textContent = 'Creating your account…';
    try {
      const { error } = await auth.signUp.email({ name: name.trim(), email: email.trim(), password });
      if (error) {
        status.textContent = 'Could not create the account. Check your details and try again.';
        return;
      }
      form.reset();
      form.hidden = true;
      if (!(await showCurrentUser())) {
        status.textContent = 'Account created. Check your inbox if email verification is required.';
      }
    } catch {
      status.textContent = form.hidden
        ? 'Account created, but the current session could not be read.'
        : 'Signup is temporarily unavailable.';
    } finally {
      button.disabled = false;
    }
  });
  form.hidden = false;
  status.textContent = '';
}

try { mountV3Motion(); } catch { /* Signup remains usable without motion. */ }

initialize().catch(() => {
  status.textContent = 'Email signup is temporarily unavailable.';
});
