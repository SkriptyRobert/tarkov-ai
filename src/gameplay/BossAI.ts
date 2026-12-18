export const elite = ["Předák", "Strážný", "Strážný"];

export type RoleProfile = {
  combatSpeed: number;
  sprintSpeed: number;
  burst: number;
  cadence: number;
  pause: number;
  mag: number;
  reload: number;
  reaction: number;
  accuracy: number;
  damage: number;
  range: [number, number];
  coverBias: number;
  flankBias: number;
  suppress: boolean;
  ammoName: string;
  retreatFrac: number;
  healAmount: number;
  firstShotDelay: [number, number];
  pushRange: number;
};

const profiles: Record<string, RoleProfile> = {
  Předák: {
    combatSpeed: 3.35,
    sprintSpeed: 4.6,
    burst: 6,
    cadence: 0.12,
    pause: 0.85,
    mag: 36,
    reload: 1.45,
    reaction: 2.15,
    accuracy: 0.42,
    damage: 36,
    range: [5, 16],
    coverBias: 0.35,
    flankBias: 0.65,
    suppress: true,
    ammoName: "5.45×39 BP",
    retreatFrac: 0.45,
    healAmount: 75,
    firstShotDelay: [0.24, 0.36],
    pushRange: 18,
  },
  Strážný: {
    combatSpeed: 2.95,
    sprintSpeed: 4.25,
    burst: 4,
    cadence: 0.15,
    pause: 1.15,
    mag: 20,
    reload: 1.65,
    reaction: 1.35,
    accuracy: 0.29,
    damage: 30,
    range: [6, 17],
    coverBias: 0.62,
    flankBias: 0.85,
    suppress: true,
    ammoName: "5.45×39 PS",
    retreatFrac: 0.35,
    healAmount: 45,
    firstShotDelay: [0.38, 0.58],
    pushRange: 10,
  },
  Scav: {
    combatSpeed: 2.5,
    sprintSpeed: 3.7,
    burst: 3,
    cadence: 0.21,
    pause: 1.55,
    mag: 10,
    reload: 2.0,
    reaction: 0.95,
    accuracy: 0.2,
    damage: 24,
    range: [9, 22],
    coverBias: 0.82,
    flankBias: 0.48,
    suppress: false,
    ammoName: "5.45×39 HP",
    retreatFrac: 0.35,
    healAmount: 35,
    firstShotDelay: [0.55, 0.8],
    pushRange: 0,
  },
};

export function profile(role: string): RoleProfile {
  return profiles[role] ?? profiles.Scav;
}

export function tactics(role: string, t: number, range: number) {
  return role === "Scav"
    ? range > 19
      ? 0.25
      : Math.sin(t * 2) * 0.14
    : range > 6
      ? 0.78
      : 0;
}
