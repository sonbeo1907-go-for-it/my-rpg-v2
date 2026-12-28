import test from 'node:test';
import assert from 'node:assert/strict';
import { loadContent } from '../scripts/load-content.mjs';
import { createGameMusic } from '../src/ui/game-music.js';
const content = await loadContent();
const flush = () => new Promise(resolve => setImmediate(resolve));
function fixture() {
  const audios = [];
  const music = createGameMusic({ content, audioFactory: () => {
    const audio = { currentTime: 0, playing: false, playCalls: 0, addEventListener() {}, pause() { this.playing = false; }, play() { this.playing = true; this.playCalls++; return this.failure ? Promise.reject(this.failure) : Promise.resolve(); } };
    audios.push(audio); return audio;
  }});
  return { music, audios, battle: audios[0], tavern: audios[1], shop: audios[2] };
}
test('tavern loops on home, pauses in menus/hidden tabs and resumes its position without restarting battle music', async () => {
  const { music, tavern, battle } = fixture();
  music.setRoute('/'); assert.equal(tavern.playCalls, 0);
  music.setRoute('/home'); await flush();
  assert.equal(tavern.src, '/bgm/tavern.mp3'); assert.equal(tavern.loop, true); assert.equal(tavern.playing, true);
  tavern.currentTime = 12; music.setRoute('/party'); assert.equal(tavern.playing, false);
  music.setRoute('/home'); await flush(); assert.equal(tavern.currentTime, 12);
  music.start('boss'); music.setRoute('/battle'); await flush();
  assert.equal(tavern.playing, false); assert.equal(battle.playing, true); battle.currentTime = 42;
  music.setRoute('/home'); await flush(); assert.equal(battle.playing, false); assert.equal(tavern.currentTime, 12);
  music.setRoute('/battle'); await flush(); assert.equal(battle.currentTime, 42);
  music.start('victory'); await flush(); assert.equal(battle.loop, false);
  music.setRoute('/home'); await flush(); assert.equal(tavern.loop, true); assert.equal(battle.playing, false);
  music.setVisible(false); assert.equal(tavern.playing, false);
  music.setVisible(true); await flush(); assert.equal(tavern.playing, true);
});
test('mute/volume apply across scenes and autoplay can be retried on home', async () => {
  const { music, tavern, battle } = fixture();
  tavern.failure = Object.assign(new Error('gesture'), { name: 'NotAllowedError' });
  music.setRoute('/home'); await flush(); assert.equal(music.state().blocked, true);
  tavern.failure = null; music.toggle(); await flush(); assert.equal(tavern.playing, true); assert.equal(music.state().enabled, true);
  music.setVolume(.6); assert.equal(tavern.volume, .6); assert.equal(battle.volume, .6);
  music.toggle(); music.start('normal'); music.setRoute('/battle'); await flush();
  assert.equal(music.state().enabled, false); assert.equal(battle.playing, false);
  music.toggle(); await flush(); assert.equal(battle.playing, true);
  music.setRoute('/home'); await flush(); assert.equal(tavern.playing, true); assert.equal(battle.playing, false);
  music.stop(); assert.equal(tavern.playing, false); assert.equal(battle.playing, false);
});

test('shop loops independently, resumes across tabs/visits and shares visibility and audio controls', async () => {
  const { music, shop, tavern, battle } = fixture();
  music.setRoute('/home'); await flush(); tavern.currentTime = 14;
  music.setRoute('/shop'); await flush();
  assert.equal(shop.src, '/bgm/shop.mp3'); assert.equal(shop.loop, true);
  assert.equal(shop.playing, true); assert.equal(tavern.playing, false); assert.equal(battle.playing, false);
  shop.currentTime = 23; const calls = shop.playCalls;
  music.setRoute('/shop'); await flush(); // Both Shop tabs share usePathname() === /shop.
  assert.equal(shop.currentTime, 23); assert.equal(shop.playCalls, calls);
  music.setVolume(.6); for (const audio of [shop, tavern, battle]) assert.equal(audio.volume, .6);
  music.toggle(); assert.equal(shop.playing, false);
  music.toggle(); await flush(); assert.equal(shop.playing, true);
  music.setVisible(false); assert.equal(shop.playing, false);
  music.setVisible(true); await flush(); assert.equal(shop.playing, true);
  music.setRoute('/home'); await flush(); assert.equal(shop.playing, false); assert.equal(tavern.currentTime, 14);
  music.start('boss'); music.setRoute('/battle'); await flush();
  assert.equal(shop.playing, false); assert.equal(tavern.playing, false); assert.equal(battle.playing, true);
  music.setRoute('/shop'); await flush(); assert.equal(shop.currentTime, 23); assert.equal(battle.playing, false);
  music.setRoute('/inventory'); assert.equal(shop.playing, false);
  music.setRoute('/shop'); await flush(); music.stop();
  for (const audio of [shop, tavern, battle]) { assert.equal(audio.playing, false); assert.equal(audio.currentTime, 0); }
});

test('unrecorded chronicle menu pauses in battle, resumes across stages and never overlaps boss music',async()=>{
 const audios=[],music=createGameMusic({content,audioFactory:()=>{const a={currentTime:0,playing:false,addEventListener(){},pause(){this.playing=false;},play(){this.playing=true;return Promise.resolve();}};audios.push(a);return a;}});
 music.setRoute('/chronicles/unrecorded/chimera');await flush();const menu=audios.find(a=>a.src==='/bgm/bgn_song_menu.mp3');assert.ok(menu);assert.equal(menu.playing,true);menu.currentTime=15;
 music.setRoute('/chronicles/unrecorded/ego');await flush();assert.equal(menu.currentTime,15);music.start('song_ego');music.setRoute('/battle');await flush();assert.equal(menu.playing,false);assert.equal(audios[0].src,'/bgm/bgm_sp_song_ego.mp3');assert.equal(audios[0].playing,true);
 music.setRoute('/chronicles/unrecorded/ego');await flush();assert.equal(menu.currentTime,15);assert.equal(menu.playing,true);assert.equal(audios[0].playing,false);music.setVisible(false);assert.equal(menu.playing,false);music.stop();
});

test('Northern key quests use regional combat and boss BGM while snowy home keeps its own track',async()=>{
 assert.equal(content.encounters.north_ke_01.bgm,'drageshelmfjall');assert.equal(content.encounters.north_ke_02.bgm,'drageshelmfjall_boss');
 assert.deepEqual(content.music.drageshelmfjall.tracks,['/bgm/bt1_drageshelmfjall.mp3','/bgm/bt2_drageshelmfjall.mp3']);
 assert.deepEqual(content.music.drageshelmfjall_boss.tracks,['/bgm/boss_drageshelmfjall.mp3']);
 const {music,battle,tavern}=fixture();music.start(content.encounters.north_ke_01.bgm);music.setRoute('/battle');await flush();assert.ok(content.music.drageshelmfjall.tracks.includes(battle.src));assert.equal(battle.loop,true);
 music.start(content.encounters.north_ke_02.bgm);await flush();assert.equal(battle.src,'/bgm/boss_drageshelmfjall.mp3');assert.equal(battle.loop,true);
 music.setHomeMusic('home_snow_town');music.setRoute('/home');await flush();assert.equal(tavern.src,'/bgm/bgm_snow_town.mp3');assert.equal(battle.playing,false);music.stop();
});


test('Protomut uses its dedicated looping battle track and restores the menu after combat',async()=>{
 const {music,battle}=fixture();
 assert.equal(content.encounters.imprisoned_protomut.bgm,'protomut');
 assert.deepEqual(content.music.protomut.tracks,['/bgm/bgm_protomut.mp3']);
 music.setRoute('/chronicles/imprisoned/protomut');await flush();assert.equal(music.state().group,'imprisoned_menu');
 music.start(content.encounters.imprisoned_protomut.bgm);music.setRoute('/battle');await flush();assert.equal(battle.src,'/bgm/bgm_protomut.mp3');assert.equal(battle.loop,true);assert.equal(battle.playing,true);
 music.setRoute('/chronicles/imprisoned/protomut');await flush();assert.equal(battle.playing,false);assert.equal(music.state().group,'imprisoned_menu');assert.equal(music.state().playing,true);music.stop();
});

test('the awakening flash starts the reveal track and carries it through cards and results', async()=>{
  const {music,audios}=fixture();
  for(const [route,file] of [['','gacha_menu__bgm'],['/awakening','gacha_reveal_ost'],['/reveal','gacha_reveal_ost'],['/results','gacha_reveal_ost'],['','gacha_menu__bgm']]){
    music.setRoute('/recruitment'+route);
    await flush();
    const playing=audios.filter(a=>a.playing);
    assert.equal(playing.length,1);
    assert.equal(playing[0].src,'/bgm/'+file+'.mp3');
    if(route==='') {
      const queued=audios.find(a=>a.src==='/bgm/gacha_reveal_ost.mp3');
      assert.equal(queued.preload,'auto');
      assert.equal(queued.playing,false);
    }
    if(route==='/awakening'){
      assert.equal(playing[0].currentTime,1.65);
      playing[0].currentTime=9;
    }
    if(route==='/reveal'||route==='/results')assert.equal(playing[0].currentTime,9);
  }
});
