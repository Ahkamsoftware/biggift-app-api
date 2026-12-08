import React from 'react';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export type DropdownOption =
  | string
  | { value: string; label: React.ReactNode; disabled?: boolean };

export interface DropdownProps {
  /** Selected value. Use '' for "nothing selected" (shows the placeholder). */
  value: string;
  onChange: (value: string) => void;
  /** Plain strings, or { value, label } objects. */
  options: DropdownOption[];
  placeholder?: string;
  /** Optional label rendered above the dropdown. */
  label?: React.ReactNode;
  /** true for a red border only; a string also shows the message below. */
  error?: string | boolean;
  id?: string;
  /** Needed for native form submission / `required` validation. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  /** sm = filters/toolbars, md = default, lg = full forms. */
  size?: 'sm' | 'md' | 'lg';
  /** Classes for the wrapper (use for width/margins). */
  className?: string;
  /** Classes for the clickable trigger box. */
  triggerClassName?: string;
}

const sizeClasses: Record<NonNullable<DropdownProps['size']>, string> = {
  sm: 'h-9 px-3 text-xs',
  md: 'h-10 px-3 text-sm',
  lg: 'h-12 px-4 text-sm rounded-xl',
};

const normalize = (option: DropdownOption) =>
  typeof option === 'string' ? { value: option, label: option } : option;

const Dropdown = React.forwardRef<HTMLButtonElement, DropdownProps>(
  (
    {
      value,
      onChange,
      options,
      placeholder = 'Select an option',
      label,
      error,
      id,
      name,
      required,
      disabled,
      size = 'md',
      className,
      triggerClassName,
    },
    ref
  ) => {
    const generatedId = React.useId();
    const triggerId = id ?? generatedId;
    const errorMessage = typeof error === 'string' ? error : undefined;

    return (
      <div className={cn('w-full', className)}>
        {label && (
          <label
            htmlFor={triggerId}
            className="block text-sm font-medium text-foreground mb-2"
          >
            {label}
          </label>
        )}
        <Select
          value={value}
          onValueChange={onChange}
          name={name}
          required={required}
          disabled={disabled}
        >
          <SelectTrigger
            ref={ref}
            id={triggerId}
            aria-invalid={!!error}
            className={cn(
              'bg-background text-left',
              sizeClasses[size],
              !value && 'text-muted-foreground',
              error && 'border-destructive focus:border-destructive focus:ring-destructive/15',
              triggerClassName
            )}
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {options.map(normalize)
              // Radix does not allow an empty-string item; the placeholder covers it.
              .filter((option) => option.value !== '')
              .map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className={size === 'sm' ? 'text-xs' : undefined}
                >
                  {option.label}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        {errorMessage && (
          <p className="text-destructive text-sm mt-1">{errorMessage}</p>
        )}
      </div>
    );
  }
);
Dropdown.displayName = 'Dropdown';

export default Dropdown;
