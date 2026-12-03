import { forwardRef } from "react";
import type { SelectHTMLAttributes } from "react";

export interface LocalSelectOption {
  label: string;
  value: string | number;
  disabled?: boolean;
}

export interface LocalSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options?: readonly LocalSelectOption[];
}

const LocalSelect = forwardRef<HTMLSelectElement, LocalSelectProps>(
  ({ children, className, label, options, ...props }, ref) => {
    return (
      <div className="w-full flex-1 ">
        {label && (
          <div className="fieldset-label font-semibold  mb-2">
            <span className="text-sm">{label}</span>
          </div>
        )}
        <select
          ref={ref}
          className={`select flex-1 select-bordered w-full  ${className || ""}`}
          {...props}
        >
          {children}
          {options?.map((option) => (
            <option
              key={String(option.value)}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>
      </div>
    );
  },
);

LocalSelect.displayName = "LocalSelect";

export default LocalSelect;
