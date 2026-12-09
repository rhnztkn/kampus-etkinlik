// API tarihi GG-AA-YYYY verir ve öyle bekler: "15-10-2026".
// input type="date" ise YYYY-AA-GG ister: "2026-10-15".

/** API → kutu: "15-10-2026" → "2026-10-15" (düzenleme formunu doldururken) */
export function apiDateToInput(apiDate: string): string {
  const [day, month, year] = apiDate.split("-");
  return [year, month, day].join("-");
}

/** Kutu → API: "2026-10-15" → "15-10-2026" (API'ye gönderirken) */
export function inputDateToApi(inputDate: string): string {
  const [year, month, day] = inputDate.split("-");
  return [day, month, year].join("-");
}

/** Ekranda gösterim: "15-10-2026" → "15 Ekim 2026" */
export function formatDate(apiDate: string): string {
  const [day, month, year] = apiDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return apiDate;
  return date.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
