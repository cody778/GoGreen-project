import type { ComponentProps } from "react";

type FieldProps = ComponentProps<"input"> & {
  label: string;
  icon?: string;
};

export function Field({ label, icon, ...inputProps }: FieldProps) {
  return (
    <label className="field">
      {label}
      <span className="field-input">
        {icon && <img src={icon} alt="" width="20" height="20" />}
        <input {...inputProps} />
      </span>
    </label>
  );
}
