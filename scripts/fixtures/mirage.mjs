import {grantEligibleUpgrades} from '../../src/core/story-events.js';
import {createGameSave} from '../../src/core/game-save.js';
import {INTRO_STORY_FINALS} from '../../src/core/story-gates.js';

export function unlockedMirageSave(content){
  const save=createGameSave(content);
  for(const final of INTRO_STORY_FINALS){
    const story=content.travelerStories[content.encounters[final].travelerStory];
    for(const chapter of story.chapters){
      save.claimedFirstClearRewards.push(chapter);
      for(const reward of content.encounters[chapter].firstClearRewards??[]){
        if(reward.upgradeId)save.storyFlags.push(content.upgrades[reward.upgradeId].requires.storyFlag);
      }
    }
  }
  grantEligibleUpgrades(save,content);
  return save;
}
