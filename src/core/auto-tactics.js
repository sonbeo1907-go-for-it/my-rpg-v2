export const AUTO_TACTICS = {
  safe: {damage: .85, protection: 1.65, teamSetup: 1, selfSetup: 1.4, healBelow: .60, reserveMp: .08, rescue: 1150},
  balanced: {damage: 1, protection: 1.10, teamSetup: 1.15, selfSetup: 1.65, healBelow: .45, reserveMp: 0, rescue: 850},
  all_in: {damage: 1.4, protection: .30, teamSetup: 1.4, selfSetup: 1.95, healBelow: .28, reserveMp: -.10, rescue: 85},
};

export const DEFAULT_AUTO_TACTIC = 'balanced';

export function normalizeAutoTactic(value) {
  return typeof value==='string'&&Object.hasOwn(AUTO_TACTICS,value) ? value : DEFAULT_AUTO_TACTIC;
}
