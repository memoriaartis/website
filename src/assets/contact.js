(() => {
  const form = document.querySelector('[data-contact-form]');
  if (!form) return;
  const button = form.querySelector('[type=submit]');
  const status = form.querySelector('[role=status]');
  const idleLabel = button.textContent;
  let token = '';
  let busy = false;
  let widget;
  const disable = () => { token = ''; button.disabled = true; };
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.async = true;
  script.onerror = () => { disable(); status.textContent = form.dataset.failure; };
  script.onload = () => {
    try {
      widget = window.turnstile.render(form.querySelector('[data-turnstile]'), {
        sitekey: form.dataset.sitekey,
        action: 'contact',
        language: 'fr',
        theme: 'light',
        size: 'flexible',
        callback: value => { token = value; button.disabled = busy; },
        'expired-callback': disable,
        'error-callback': () => { disable(); status.textContent = form.dataset.verificationError; },
      });
    } catch { disable(); status.textContent = form.dataset.failure; }
  };
  document.head.append(script);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !form.reportValidity()) return;
    if (!token) { status.textContent = form.dataset.verificationError; return; }
    busy = true;
    button.disabled = true;
    button.textContent = form.dataset.sending;
    form.setAttribute('aria-busy', 'true');
    status.textContent = form.dataset.sending;
    const data = new FormData(form);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        body: JSON.stringify({
          name: data.get('name'), email: data.get('email'),
          organisation: data.get('organisation'), subject: data.get('subject'),
          message: data.get('message'), website: data.get('website'), token,
        }),
        signal: AbortSignal.timeout(45000),
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true || result.code !== 'sent') {
        console.warn('Memoria Artis contact:', response.status, result.code);
        status.textContent = response.status === 429 ? form.dataset.rateLimit
          : result.code === 'verification' ? form.dataset.verificationError : form.dataset.failure;
        return;
      }
      form.reset();
      for (const field of form.querySelectorAll('[aria-invalid]')) field.removeAttribute('aria-invalid');
      for (const error of form.querySelectorAll('.error')) error.textContent = '';
      status.textContent = form.dataset.success;
      status.focus();
    } catch {
      console.warn('Memoria Artis contact: request could not be completed');
      status.textContent = form.dataset.failure;
    }
    finally {
      busy = false;
      button.textContent = idleLabel;
      form.removeAttribute('aria-busy');
      disable();
      if (widget !== undefined) window.turnstile.reset(widget);
    }
  });
})();
