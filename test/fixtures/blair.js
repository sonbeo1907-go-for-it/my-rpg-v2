import {blairBooks,reopened} from '../../src/core/blair-cases.js';

// Fixtures that iterate the whole encounter catalog also need the investigation prerequisites.
export function openCaseBattles(save){
  save.storyFlags.push('east_campaign_completed', ...reopened.map(n=>'blair.'+n.id), ...blairBooks.flatMap(b=>b.nodes.map(n=>'blair.'+n.id)));
}
