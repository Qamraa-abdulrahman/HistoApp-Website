type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const FALLBACK_EMAIL = 'info@histo-app.com';

type Messages = Record<string, string>;

/** The texts come from src/i18n through the form's data-messages attribute. */
function errorFor(control: Control, m: Messages): string {
  const value = control.value.trim();
  switch (control.name) {
    case 'phone': {
      // Arabic-Indic digits are accepted too.
      const digits = value.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[\s()-]/g, '').replace(/^(\+966|00966|0)/, '');
      if (!value) return m.phoneEmpty;
      return /^5\d{8}$/.test(digits) ? '' : m.phoneInvalid;
    }
    case 'email':
      if (!value) return m.emailEmpty;
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? '' : m.emailInvalid;
    default:
      return value ? '' : m[control.name];
  }
}

/** Validates the form and posts it as JSON to PUBLIC_FORM_ENDPOINT.
 *  Success is shown only after a 2xx response. Without an endpoint the visitor
 *  is told plainly that nothing was sent. */
export function initContactForm(form: HTMLFormElement) {
  const controls = [...form.querySelectorAll<Control>('.field__control')];
  const status = form.querySelector<HTMLElement>('[data-status]')!;
  const submit = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const touched = new Set<Control>();
  const messages: Messages = JSON.parse(form.dataset.messages!);

  function validate(control: Control): boolean {
    const error = errorFor(control, messages);
    const field = control.closest('.field')!;
    field.classList.toggle('is-invalid', !!error);
    field.classList.toggle('is-valid', !error);
    control.setAttribute('aria-invalid', String(!!error));
    field.querySelector('.field__error')!.textContent = error;
    return !error;
  }

  function showStatus(kind: 'info' | 'success' | 'error', text: string, withEmail = false) {
    status.dataset.kind = kind;
    status.hidden = false;
    status.textContent = text;
    if (withEmail) {
      const link = document.createElement('a');
      link.dir = 'ltr';
      link.href = `mailto:${FALLBACK_EMAIL}`;
      link.textContent = FALLBACK_EMAIL;
      status.append(' ', link, '.');
    }
  }

  controls.forEach((control) => {
    control.addEventListener('blur', () => {
      if (control.value.trim()) touched.add(control);
      if (touched.has(control)) validate(control);
    });
    control.addEventListener(control instanceof HTMLSelectElement ? 'change' : 'input', () => {
      if (touched.has(control)) validate(control);
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    controls.forEach((c) => touched.add(c));
    const firstInvalid = controls.filter((c) => !validate(c))[0];
    status.hidden = true;
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    const endpoint = form.dataset.endpoint;
    if (!endpoint) {
      showStatus('info', messages.unavailable, true);
      return;
    }
    submit.disabled = true;
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      form.reset();
      touched.clear();
      controls.forEach((c) => {
        c.closest('.field')!.classList.remove('is-valid');
        c.removeAttribute('aria-invalid');
      });
      showStatus('success', messages.success);
    } catch {
      showStatus('error', messages.failure, true);
    } finally {
      submit.disabled = false;
    }
  });
}
