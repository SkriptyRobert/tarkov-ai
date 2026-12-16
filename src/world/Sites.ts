export const sites = [
  {
    name: "Rozvodna",
    x: -68,
    z: 43,
    paint: "#b65b32",
    sign: "ЭНЕРГО • 01",
    loot: "Rys",
    reward: 8500,
  },
  {
    name: "Strojírna",
    x: 68,
    z: 35,
    paint: "#466a75",
    sign: "МЕХАНИКА • 02",
    loot: "Struna",
    reward: 10500,
  },
  {
    name: "Radiostanice",
    x: 68,
    z: -39,
    paint: "#76734e",
    sign: "СВЯЗЬ • 03",
    loot: "Vulkán",
    reward: 13500,
  },
];
export function reserved(x: number, z: number, margin = 0) {
  return sites.some(
    (s) => Math.abs(x - s.x) < 11 + margin && Math.abs(z - s.z) < 8 + margin,
  );
}
