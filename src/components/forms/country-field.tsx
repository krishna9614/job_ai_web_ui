import { Globe } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { COUNTRIES } from "@/lib/profile/countries";
import { ChevronState, FieldShell, InputBox } from "./field";

type CountryFieldProps = Omit<ComponentProps<"select">, "id"> & {
  id: string;
  label?: ReactNode;
  error?: string;
  /** A saved code outside COUNTRIES, kept as an option so it isn't silently cleared. */
  savedCode?: string | null;
};

/** Country dropdown whose value is the ISO 3166-1 alpha-2 code the API stores. */
export function CountryField({ id, label = "Country", error, savedCode, ...selectProps }: CountryFieldProps) {
  const unknown = savedCode && !COUNTRIES.some((c) => c.code === savedCode.toUpperCase()) ? savedCode.toUpperCase() : null;
  return (
    <FieldShell id={id} label={label} error={error}>
      <InputBox icon={Globe} error={error} trailing={<ChevronState />}>
        <select id={id} autoComplete="country" aria-invalid={error ? true : undefined} suppressHydrationWarning {...selectProps}>
          <option value="">Select a country</option>
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
          {unknown ? <option value={unknown}>{unknown}</option> : null}
        </select>
      </InputBox>
    </FieldShell>
  );
}
