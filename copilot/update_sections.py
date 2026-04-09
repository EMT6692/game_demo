from pathlib import Path

def replace_to_marker(text, start_marker, next_marker, replacement):
    start = text.find(start_marker)
    if start == -1:
        raise SystemExit(f"start marker '{start_marker}' not found")
    next_index = text.find(next_marker, start)
    if next_index == -1:
        raise SystemExit(f"next marker '{next_marker}' not found")
    return text[:start] + replacement + text[next_index:]

text = Path('game.js').read_text(encoding='utf-8')

tile_block = """const TILE_TYPES = {
      air: {
          id: \"air\",
          name: \"Air\",
          solid: false,
          color: \"transparent\",
          hardness: 0,
          drop: null,
          light: 0
      },
      dirt: {
          id: \"dirt\",
          name: \"Dirt\",
          solid: true,
          color: \"#8c6239\",
          hardness: 1,
          drop: \"dirt\",
          light: 0
      },
      grass: {
          id: \"grass\",
          name: \"Grass\",
          solid: true,
          color: \"#5daa3d\",
          hardness: 1.1,
          drop: \"dirt\",
          light: 0
      },
      stone: {
          id: \"stone\",
          name: \"Stone\",
          solid: true,
          color: \"#676d75\",
          hardness: 2,
          drop: \"stone\",
          light: 0
      },
      wood: {
          id: \"wood\",
          name: \"Wood\",
          solid: true,
          color: \"#9c6b41\",
          hardness: 1.3,
          drop: \"wood\",
          light: 0
      },
      leaf: {
          id: \"leaf\",
          name: \"Leaves\",
          solid: false,
          color: \"#87c06b\",
          hardness: 0.7,
          drop: \"wood\",
          light: 0
      },
      sand: {
          id: \"sand\",
          name: \"Sand\",
          solid: true,
          color: \"#c9b26d\",
          hardness: 0.9,
          drop: \"sand\",
          light: 0
      },
      ore: {
          id: \"ore\",
          name: \"Crystal Ore\",
          solid: true,
          color: \"#5af2ff\",
          hardness: 3,
          drop: \"crystal\",
          light: 0.15
      },
      torch: {
          id: \"torch\",
          name: \"Torch\",
          solid: false,
          color: \"#ffcf66\",
          hardness: 0.4,
          drop: \"torch\",
          light: 0.75
      },
      workbench: {
          id: \"workbench\",
          name: \"Workbench\",
          solid: true,
          color: \"#8d5b2f\",
          hardness: 1.5,
          drop: \"workbench\",
          light: 0
      }
  };\n\n"""

item_block = """const ITEM_DEFS = {
      dirt: { id: \"dirt\", name: \"Dirt Block\", icon: \"🧱\", placeTile: \"dirt\" },
      stone: { id: \"stone\", name: \"Stone Block\", icon: \"🗿\", placeTile: \"stone\" },
      wood: { id: \"wood\", name: \"Wood Log\", icon: \"🪵\", placeTile: \"wood\" },
      sand: { id: \"sand\", name: \"Sand Block\", icon: \"🏖️\", placeTile: \"sand\" },
      crystal: { id: \"crystal\", name: \"Crystal Shard\", icon: \"🔷\", placeTile: \"ore\" },
      torch: { id: \"torch\", name: \"Torch\", icon: \"🔥\", placeTile: \"torch\" },
      plank: { id: \"plank\", name: \"Wood Plank\", icon: \"🪚\", placeTile: \"wood\" },
      workbench: { id: \"workbench\", name: \"Workbench\", icon: \"🛠️\", placeTile: \"workbench\" },
      gel: { id: \"gel\", name: \"Gel\", icon: \"🟦\" },
      herb: { id: \"herb\", name: \"Herb\", icon: \"🌿\" },
      apple: { id: \"apple\", name: \"Apple\", icon: \"🍎\" }
  };\n\n"""

recipe_block = """const CRAFTING_RECIPES = [
      {
          id: \"torch\",
          name: \"Torch\",
          requires: { wood: 1, gel: 1 },
          produces: { torch: 2 },
          description: \"Provides basic light (about 5 tiles).\"
      },
      {
          id: \"plank\",
          name: \"Wood Plank\",
          requires: { wood: 3 },
          produces: { plank: 3 },
          description: \"Useful structural block.\"
      },
      {
          id: \"workbench\",
          name: \"Workbench\",
          requires: { plank: 10 },
          produces: { workbench: 1 },
          description: \"Unlocks additional recipes.\"
      },
      {
          id: \"potion\",
          name: \"Herbal Potion\",
          requires: { herb: 2, apple: 1 },
          produces: { healthPotion: 1 },
          description: \"Restores 40 health instantly.\"
      }
  ];\n\n"""

text = replace_to_marker(text, 'const TILE_TYPES = {', 'const ITEM_DEFS = {', tile_block)
text = replace_to_marker(text, 'const ITEM_DEFS = {', 'const CRAFTING_RECIPES = [', item_block)
text = replace_to_marker(text, 'const CRAFTING_RECIPES = [', 'ITEM_DEFS.healthPotion', recipe_block)

Path('game.js').write_text(text, encoding='utf-8')
