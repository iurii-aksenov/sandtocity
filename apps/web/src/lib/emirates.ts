/** UAE product geography — satellite tiles nested under emirates. */

export type Emirate = {
  id: string;
  title: string;
  short: string;
  center: [number, number];
  zoom: number;
};

export const EMIRATES: Emirate[] = [
  { id: "dubai", title: "Dubai", short: "DXB", center: [55.27, 25.15], zoom: 10.2 },
  { id: "abu_dhabi", title: "Abu Dhabi", short: "AUH", center: [54.37, 24.45], zoom: 10.5 },
  { id: "sharjah", title: "Sharjah", short: "SHJ", center: [55.4, 25.35], zoom: 11.2 },
  { id: "ajman", title: "Ajman", short: "AJM", center: [55.48, 25.4], zoom: 12 },
  { id: "umm_al_quwain", title: "Umm Al Quwain", short: "UAQ", center: [55.55, 25.55], zoom: 11.5 },
  { id: "ras_al_khaimah", title: "Ras Al Khaimah", short: "RAK", center: [55.94, 25.79], zoom: 11 },
  { id: "fujairah", title: "Fujairah", short: "FUJ", center: [56.34, 25.14], zoom: 11 },
];

export function emirateById(id: string): Emirate {
  const e = EMIRATES.find((x) => x.id === id);
  if (!e) throw new Error(`Unknown emirate ${id}`);
  return e;
}
