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
    combatSpeed: 3.05,
    sprintSpeed: 4.3,
    burst: 5,
    cadence: 0.13,
    pause: 0.7,
    mag: 24,
    reload: 1.55,
    reaction: 1.55,
    accuracy: 0.36,
    damage: 35,
    range: [6, 17],
    coverBias: 0.42,
    flankBias: 0.85,
    suppress: true,
    ammoName: "5.45×39 PS",
    retreatFrac: 0.35,
    healAmount: 45,
    firstShotDelay: [0.28, 0.44],
    pushRange: 12,
  },
  Scav: {
    combatSpeed: 2.7,
    sprintSpeed: 3.85,
    burst: 4,
    cadence: 0.16,
    pause: 0.85,
    mag: 16,
    reload: 1.75,
    reaction: 1.25,
    accuracy: 0.31,
    damage: 32,
    range: [8, 22],
    coverBias: 0.46,
    flankBias: 0.55,
    suppress: true,
    ammoName: "5.45×39 PS",
    retreatFrac: 0.35,
    healAmount: 35,
    firstShotDelay: [0.35, 0.55],
    pushRange: 8,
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
