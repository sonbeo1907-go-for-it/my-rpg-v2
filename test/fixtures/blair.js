import {blairBooks} from '../../src/core/blair-cases.js';

// Fixtures that iterate the whole encounter catalog also need the investigation prerequisites.
export function openCaseBattles(save){
  save.storyFlags.push('east_campaign_completed', ...blairBooks.flatMap(b=>b.nodes.map(n=>'blair.'+n.id)));
}
