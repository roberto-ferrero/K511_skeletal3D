import type { EntityType } from "@tmog/nocode";

export const NOCODE_SPRITE_URLS: Record<EntityType, string> = {
  hero: "/no-code/assets/characters/hero.png",
  orcScout: "/no-code/assets/characters/orc-scout.png",
  orcBrute: "/no-code/assets/characters/orc-brute.png",
  slime: "/no-code/assets/characters/slime.png",
  goblinEngineer: "/no-code/assets/characters/goblin-engineer.png",
  grassPlatform: "/no-code/assets/world/grass-platform.png",
  floatingIsland: "/no-code/assets/world/floating-island.png",
  chunkyRock: "/no-code/assets/world/chunky-rock.png",
  fantasyTree: "/no-code/assets/world/fantasy-tree.png",
  woodenBridge: "/no-code/assets/world/wooden-bridge.png",
  crystal: "/no-code/assets/world/crystal.png",
  treasureChest: "/no-code/assets/world/treasure-chest.png",
};

export function getNoCodeSpriteUrl(type: EntityType): string {
  return NOCODE_SPRITE_URLS[type];
}
