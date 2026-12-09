import { SelectHTMLAttributes, useEffect, useRef } from 'react';

/**
 * A drop-down that React leaves alone while it is open.
 *
 * A controlled <select> has its chosen option written again on every render,
 * and the app re-renders on every step the band plays. That rewriting makes an
 * open list jump back or close under the pointer. This one only touches the
 * element when the value it should show really is different.
 */
export function Pick({ value, children, ...rest }: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'defaultValue'> & { value: string | number }) {
  const ref = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && el.value !== String(value)) el.value = String(value);
  });
  return (
    <select ref={ref} defaultValue={value} {...rest}>
      {children}
    </select>
  );
}
