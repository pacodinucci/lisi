"use client";

import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";

export function PasswordField({ id, label, autoComplete, error, description }: {
  id: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  error?: string;
  description?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup>
        <InputGroupInput id={id} name={id} type={visible ? "text" : "password"} autoComplete={autoComplete} required aria-invalid={!!error} aria-describedby={[description && `${id}-description`, error && `${id}-error`].filter(Boolean).join(" ") || undefined} />
        <InputGroupAddon align="inline-end">
          <InputGroupButton aria-label={`${visible ? "Ocultar" : "Mostrar"} ${label.toLowerCase()}`} aria-controls={id} aria-pressed={visible} onClick={() => setVisible(value => !value)}>
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {description && <FieldDescription id={`${id}-description`}>{description}</FieldDescription>}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  );
}
