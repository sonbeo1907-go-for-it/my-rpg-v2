import {seaNodes} from '../../src/core/bellhaven.js';
import {blairBooks,reopened} from '../../src/core/blair-cases.js';

// Fixtures that iterate the whole encounter catalog also need the investigation prerequisites.
export function openCaseBattles(save){
  save.storyFlags.push(...seaNodes.map(n=>'bh.run.'+n.id+'.done'), 'bh.run.order.choice.deliberate','bh.run.clock.choice.aligned','bh.run.lift.choice.split');
  save.storyFlags.push('east_campaign_completed', ...reopened.map(n=>'blair.'+n.id), ...blairBooks.flatMap(b=>b.nodes.map(n=>'blair.'+n.id)));
}
