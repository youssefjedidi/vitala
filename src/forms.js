import { useState } from 'react';

export function useFields(initial, onEdit) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  return {
    values, errors, setValues, setErrors,
    input(key) {
      return { name: key, value: values[key], error: errors[key], onChange: event => {
        onEdit?.();
        setValues(current => ({ ...current, [key]: event.target.value }));
        setErrors(current => ({ ...current, [key]: undefined }));
      } };
    },
  };
}

export function focusFirstError(form, errors) {
  const field = form.elements.namedItem(Object.keys(errors)[0]);
  requestAnimationFrame(() => field?.focus());
}
