// Formatos de presentación (solo para mostrar; no modifican los datos guardados).

// Palabras que en un nombre propio van en minúscula, salvo al inicio
const LOWERCASE_WORDS = new Set(["de", "del", "la", "las", "los", "el", "y", "e", "en"]);

// Siglas que se mantienen en mayúscula
const ACRONYMS = new Set(["pde", "sac", "eirl", "srl", "bcp", "bbva", "bn", "cci"]);

/** «SAN JUAN DE LURIGANCHO» → «San Juan de Lurigancho». */
export function toTitleCase(text) {
  if (!text) return "";
  return String(text)
    .trim()
    .toLocaleLowerCase("es")
    .split(/\s+/)
    .map((word, index) => {
      if (ACRONYMS.has(word)) return word.toLocaleUpperCase("es");
      if (index > 0 && LOWERCASE_WORDS.has(word)) return word;
      return word.charAt(0).toLocaleUpperCase("es") + word.slice(1);
    })
    .join(" ");
}

/** Celular peruano (9 dígitos, empieza en 9): «959141444» → «959 141 444». Lo demás queda igual. */
export function formatPhone(phone) {
  if (!phone) return "";
  const raw = String(phone).trim();
  const digits = raw.replace(/[\s-]/g, "");
  return /^9\d{8}$/.test(digits) ? digits.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3") : raw;
}
