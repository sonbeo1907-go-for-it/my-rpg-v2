export function isMoonlightCharacter(actor) {
  return Boolean(actor.moonlightRevelation || actor.moonlightBlessings?.length ||
    actor.passive?.blessingId || actor.passive?.type === 'moonlight_hymn');
}
