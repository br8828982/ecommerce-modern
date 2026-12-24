"use client";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/** One labelled form field — label wiring, spacing and input props in one place.
 *  Pages declare fields as data (config arrays) instead of repeating markup. */
export type FieldConfig = {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  inputMode?: "numeric" | "tel" | "email" | "url" | "search" | "decimal";
  maxLength?: number;
  required?: boolean;
  placeholder?: string;
  multiline?: boolean;
  span2?: boolean;
};

export function FormField({ field, value, onChange, idPrefix }: {
  field: FieldConfig;
  value: string;
  onChange: (value: string) => void;
  idPrefix: string;
}) {
  const id = `${idPrefix}-${field.name}`;
  const common = {
    id,
    value,
    required: field.required,
    placeholder: field.placeholder,
    autoComplete: field.autoComplete,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
  };
  return (
    <div className={field.span2 ? "sm:col-span-2" : undefined}>
      <Label htmlFor={id}>{field.label}</Label>
      {field.multiline
        ? <Textarea {...common} />
        : <Input {...common} type={field.type} inputMode={field.inputMode} maxLength={field.maxLength} />}
    </div>
  );
}
