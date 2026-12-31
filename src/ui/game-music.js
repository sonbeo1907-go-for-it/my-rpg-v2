import {createArenaScore,advanceArenaScore,arenaMusicGroup} from './arena-music.js';
import { createBattleMusic } from './battle-music.js';

// Separate playback positions, shared controls. Only the current scene can play.
export function createGameMusic({ content, audioFactory = () => document.createElement('audio'), enabled = true, volume = .35, onChange = () => {}, random = Math.random }) {
  let homeGroup = "tavern";
  let scene = null, visible = true, override = null, arenaScore = null, arenaSession = null;
  const selected = () => scene === "battle" && override ? "override" : scene;
  let players;
  const state = () => selected() ? players[selected()].state() : { enabled, volume, track: null, group: null, finished: false, active: false, visible: false, playing: false, blocked: false, error: false };
  const report = () => onChange(state());
  const create = () => createBattleMusic({ content, audio: audioFactory(), enabled, volume, random, onChange: () => { if (players) report(); } });
  players = { battle: create(), tavern: create(), shop: create(), override: create(), arena_menu: create(), song_menu: create(), imprisoned_menu: create(), tournament: create(), gacha_menu: create(), gacha_reveal: create() };
  function sync() {
    // Pause the outgoing scene before allowing the incoming scene to play.
    for (const [id, player] of Object.entries(players)) if (id !== selected()) player.setVisible(false);
    if (selected()) players[selected()].setVisible(visible);
    report();
  }
  return {
    setHomeMusic(group) {
      const next=group&&content.music[group]?group:"tavern";if(next===homeGroup)return;homeGroup=next;players.tavern.setVisible(false);players.tavern.start(homeGroup);sync();
    },
    start(group, { preserveOverride = false } = {}) {
      arenaScore = null; arenaSession = null;
      // A room change replaces the backing track while the summon keeps its position.
      if (!preserveOverride) { override = null; players.override.stop(); }
      players.battle.start(group);
      sync();
    },
    updateArena(battle, sessionId) {
      if (!battle?.arena || battle.outcome) return;
      const fresh = arenaSession !== sessionId || !arenaScore;
      if (fresh) { arenaSession = sessionId; arenaScore = createArenaScore(content, battle.actors, random); }
      const next = fresh ? arenaScore : advanceArenaScore(arenaScore, battle.actors), changed = next !== arenaScore;
      arenaScore = next;
      if (!fresh && !changed) return;
      override = null; players.override.stop();
      players.battle.start(arenaMusicGroup(arenaScore));
      sync();
    },
    setTournament(group) {
      if(!group||!content.music[group])return;
      if(players.tournament.state().group!==group||!players.tournament.state().active)players.tournament.start(group);
      sync();
    },
    setBattleOverride(group) {
      const next = group && content.music[group] ? group : null;
      if (next === override) return;
      override = next;
      // Pause the base track before loading the overlay; keep its playback position.
      players.override.setVisible(false);
      players.battle.setVisible(false);
      if (next) players.override.start(next); else players.override.stop();
      sync();
    },
    stop() { arenaScore = null; arenaSession = null; override = null; for (const player of Object.values(players)) player.stop(); },
    setRoute(path) {
      const reveal = path === '/recruitment/awakening' || path === '/recruitment/reveal' || path === '/recruitment/results';
      if(scene==='gacha_reveal'&&!reveal)players.gacha_reveal.stop();
      scene = path === '/chronicles/blair/bellhaven' && content.music.song_menu ? 'song_menu' : reveal ? 'gacha_reveal' : path === '/recruitment' ? 'gacha_menu' : path.startsWith('/chronicles/imprisoned/')&&content.music.imprisoned_menu?'imprisoned_menu':path.startsWith('/chronicles/academy')&&content.music.tournament_first_half?'tournament':path.startsWith('/chronicles/unrecorded/')&&content.music.song_menu?'song_menu':path === '/home' ? 'tavern' : path === '/shop' ? 'shop' : path === '/battle' ? 'battle' : (path === '/arena' || path.startsWith('/arena/')) && content.music.arena_menu ? 'arena_menu' : null;
      if (scene === 'gacha_menu' && content.music.gacha_reveal) players.gacha_reveal.prepare('gacha_reveal');
      if(scene==='tournament'&&!players.tournament.state().active)players.tournament.start('tournament_first_half');
      if ((scene === 'gacha_menu' || scene === 'gacha_reveal' || scene === 'tavern' || scene === 'shop' || scene === 'arena_menu' || scene === 'song_menu' || scene === 'imprisoned_menu') && !players[scene].state().active) players[scene].start(scene==='tavern'?homeGroup:scene);
      sync();
    },
    setVisible(value) { visible = Boolean(value); sync(); },
    setEnabled(value) {
      enabled = Boolean(value);
      const current = selected() && players[selected()];
      if (enabled && current && (current.state().blocked || current.state().error)) current.toggle();
      for (const player of Object.values(players)) player.setEnabled(enabled);
      report();
    },
    toggle() {
      const current = selected() && players[selected()];
      if (current && (current.state().blocked || current.state().error)) { current.toggle(); enabled = current.state().enabled; }
      else enabled = !enabled;
      for (const player of Object.values(players)) player.setEnabled(enabled);
      report();
    },
    setVolume(value) {
      if (!Number.isFinite(value) || value < 0 || value > 1) return;
      volume = value;
      for (const player of Object.values(players)) player.setVolume(value);
      report();
    },
    state
  };
}
