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
};

const profiles: Record<string, RoleProfile> = {
  Předák: {
    combatSpeed: 3.1,
    sprintSpeed: 4.3,
    burst: 4,
    cadence: 0.135,
    pause: 1.0,
    mag: 24,
    reload: 1.55,
    reaction: 1.65,
    accuracy: 0.34,
    damage: 17,
    range: [5, 14],
    coverBias: 0.45,
    flankBias: 0.55,
    suppress: true,
  },
  Strážný: {
    combatSpeed: 2.85,
    sprintSpeed: 4.1,
    burst: 3,
    cadence: 0.15,
    pause: 1.2,
    mag: 18,
    reload: 1.7,
    reaction: 1.4,
    accuracy: 0.3,
    damage: 11,
    range: [6, 17],
    coverBias: 0.65,
    flankBias: 0.85,
    suppress: true,
  },
  Scav: {
    combatSpeed: 2.5,
    sprintSpeed: 3.7,
    burst: 3,
    cadence: 0.185,
    pause: 1.55,
    mag: 10,
    reload: 2.0,
    reaction: 1.0,
    accuracy: 0.25,
    damage: 9,
    range: [9, 22],
    coverBias: 0.82,
    flankBias: 0.48,
    suppress: false,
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
