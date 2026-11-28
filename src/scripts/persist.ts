type StoredForm = {
  fields: Record<string, string | boolean>;
  radios: Record<string, string>;
};

export type SharedProfile = {
  salario?: string;
  dependentes?: string;
  escala?: string;
  'horas-dia'?: string;
  jornada?: string;
  sabado?: boolean;
  admissao?: string;
  pensao?: string;
  pagamento?: string;
  cidade?: string;
  carnaval?: boolean;
  'corpus-christi'?: boolean;
};

const PROFILE_KEY = 'cltplus:profile:v1';
const SHARED_IDS: (keyof SharedProfile)[] = [
  'salario',
  'dependentes',
  'escala',
  'horas-dia',
  'jornada',
  'sabado',
  'admissao',
  'pensao',
  'pagamento',
  'cidade',
  'carnaval',
  'corpus-christi',
];

export function readSharedProfile(): SharedProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as SharedProfile) : {};
  } catch {
    return {};
  }
}

export function updateSharedProfile(patch: Partial<SharedProfile>): void {
  try {
    const current = readSharedProfile();
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ ...current, ...patch }));
  } catch {
    // ignore storage errors
  }
}

function applyFieldValue(el: HTMLInputElement | HTMLSelectElement, val: string | boolean): void {
  if (el instanceof HTMLInputElement && el.type === 'checkbox') {
    el.checked = Boolean(val);
  } else if (el instanceof HTMLSelectElement) {
    if (typeof val === 'string' && [...el.options].some((o) => o.value === val)) {
      el.value = val;
    }
  } else if (typeof val === 'string') {
    el.value = val;
  }
}

export function restoreForm(form: HTMLFormElement, key: string): void {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const data = JSON.parse(raw) as StoredForm;
      if (data.fields) {
        for (const [id, val] of Object.entries(data.fields)) {
          const el = form.querySelector<HTMLInputElement | HTMLSelectElement>(`#${CSS.escape(id)}`);
          if (el) applyFieldValue(el, val);
        }
      }
      if (data.radios) {
        for (const [name, val] of Object.entries(data.radios)) {
          const radio = form.querySelector<HTMLInputElement>(
            `input[type="radio"][name="${CSS.escape(name)}"][value="${CSS.escape(val)}"]`,
          );
          if (radio) radio.checked = true;
        }
      }
    }

    const profile = readSharedProfile();
    for (const id of SHARED_IDS) {
      const val = profile[id];
      if (val === undefined) continue;
      const el = form.querySelector<HTMLInputElement | HTMLSelectElement>(`#${CSS.escape(id)}`);
      if (el) applyFieldValue(el, val);
    }
  } catch {
    // ignore malformed storage
  }
}

export function saveForm(form: HTMLFormElement, key: string): void {
  try {
    const fields: Record<string, string | boolean> = {};
    const radios: Record<string, string> = {};
    const sharedPatch: Partial<SharedProfile> = {};

    form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select').forEach((el) => {
      if (el instanceof HTMLInputElement && el.type === 'radio') {
        if (el.checked && el.name) radios[el.name] = el.value;
        return;
      }
      if (!el.id) return;
      const val = el instanceof HTMLInputElement && el.type === 'checkbox' ? el.checked : el.value;
      fields[el.id] = val;
      if ((SHARED_IDS as string[]).includes(el.id)) {
        (sharedPatch as Record<string, string | boolean>)[el.id] = val;
      }
    });

    localStorage.setItem(key, JSON.stringify({ fields, radios } satisfies StoredForm));
    if (Object.keys(sharedPatch).length > 0) {
      updateSharedProfile(sharedPatch);
    }
  } catch {
    // ignore storage errors
  }
}

export function initFormPersistence(form: HTMLFormElement, key: string): void {
  const persist = () => saveForm(form, key);
  form.addEventListener('input', persist);
  form.addEventListener('change', persist);
}
