// Canonical desktop shelf groups, independent of the one-card mobile pagination.
export const INTRO_STORY_FINALS=['iris_story_revenge','fiona_story_drei','takeshi_story_horizon'];
export const storyNeedsIntro=story=>story.order>3;

export const mirageUnlocked = campaign => INTRO_STORY_FINALS.every(id=>campaign.claimedFirstClearRewards?.includes(id));
export function requireMirageAccess(campaign){
  if(!mirageUnlocked(campaign))throw Error('Hãy hoàn thành câu chuyện của Takeshi, Iris và Fiona để mở Hầm Ngục Ảo Ảnh.');
}
