import { useId, type ComponentProps } from "react";

type FieldProps = ComponentProps<"input"> & {
  label: string;
  icon?: string;
  error?: string;
};

export function Field({ label, icon, error, ...inputProps }: FieldProps) {
  const errorId = useId();

  return (
    <div className="field">
      <label className="field-label">
        {label}
        <span className="field-input">
          {icon && <img src={icon} alt="" width="20" height="20" />}
          <input
            {...inputProps}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
        </span>
      </label>
      {error && (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
