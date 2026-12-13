// Marks content that is waiting for real information. The UI renders these with a
// visible "placeholder" tag; search the data folder for `ph(` to find them all.
export const ph = (text) => ({ placeholder: true, text });

export const isPh = (v) => v && typeof v === "object" && v.placeholder === true;

export const textOf = (v) => (isPh(v) ? v.text : v ?? "");
