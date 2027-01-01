import {isGuildHunter} from './team-bonuses.js';

function scaleBuff(effect, definition, multiplier) {
 const modifiers = effect.appliedModifiers ?? definition.modifiers ?? {};
 return {...effect, appliedModifiers:Object.fromEntries(Object.entries(modifiers).map(([key,n])=>[key,n*multiplier]))};
}

export function recipientStatusEffect(effect, target, content) {
 if (!effect.hunterBonus || !isGuildHunter(target)) return effect;
 const definition = content.statuses[effect.status];
 const bonus = effect.hunterBonus;
 return {...scaleBuff(effect,definition,bonus.multiplier), charges:(effect.charges ?? definition.damageUses)*bonus.chargeMultiplier};
}

// Selected ally controls the bonus for every recipient; never mutate authored/ranked data.
export function selectedAllyStatusEffect(skill,effect,ally,content){
 const bonus=skill?.selectedAllyBuffBonus;
 if(!bonus)return effect;
 const matches=bonus.guild ? isGuildHunter(ally) : bonus.elements.includes(ally?.element);
 if(!matches && effect.type==='grant_extra_turn' && bonus.requireForExtraTurn)return null;
 if(!matches || effect.type!=='status')return effect;
 const definition=content.statuses[effect.status];
 if(definition?.kind!=='buff')return effect;
 const k=bonus.multiplier,next=scaleBuff(effect,definition,k);
 if(bonus.guild)return next;
 if(effect.duration!==undefined)next.duration=effect.duration*k;
 if(effect.charges!==undefined||definition.damageUses)next.charges=(effect.charges??definition.damageUses)*k;
 return next;
}
