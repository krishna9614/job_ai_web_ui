/** Like splitFullName, but keeps a saved (possibly compound) surname when the edited name still ends with it. */
export function splitEditedName(
  fullName: string,
  saved: { first_name?: string | null; middle_name?: string | null; last_name?: string | null } | null | undefined,
): { first_name: string; middle_name: string; last_name: string } {
  const name = fullName.trim().replace(/\s+/g, " ");
  const norm = (v?: string | null) => (v ?? "").trim().replace(/\s+/g, " ");
  if (saved && name === [saved.first_name, saved.middle_name, saved.last_name].map(norm).filter(Boolean).join(" ")) {
    return { first_name: norm(saved.first_name), middle_name: norm(saved.middle_name), last_name: norm(saved.last_name) };
  }
  const last = saved?.last_name?.trim().replace(/\s+/g, " ");
  if (!last || !name.endsWith(" " + last)) return splitFullName(name);
  const rest = name.slice(0, -last.length - 1);
  const savedFirst = saved?.first_name?.trim().replace(/\s+/g, " ");
  // Keep a saved multi-word first name when it's unchanged.
  if (savedFirst && (rest === savedFirst || rest.startsWith(savedFirst + " "))) {
    return { first_name: savedFirst, middle_name: rest.slice(savedFirst.length).trim(), last_name: last };
  }
  const [first, ...middle] = rest.split(" ");
  return { first_name: first, middle_name: middle.join(" "), last_name: last };
}

export function splitFullName(fullName: string): { first_name: string; middle_name: string; last_name: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { first_name: parts[0] ?? "", middle_name: "", last_name: "" };
  return {
    first_name: parts[0],
    middle_name: parts.slice(1, -1).join(" "),
    last_name: parts[parts.length - 1],
  };
}
