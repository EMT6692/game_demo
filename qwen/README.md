# Terraria-Style Game

A simplified Terraria-inspired game implemented in HTML, CSS, and JavaScript. Explore a procedurally generated world, mine resources, build structures, and battle enemies!

## Features

- Procedurally generated 2D world with different biomes
- Mining and building mechanics
- Inventory system to store collected resources
- Enemy AI with different enemy types (slimes and zombies)
- Combat system with weapons
- Health system with damage and knockback
- Day/night cycle (in progress)

## How to Play

### Controls
- **Movement**: WASD or Arrow Keys
- **Jump**: SPACE or UP Arrow
- **Mine Blocks**: Left Click
- **Place Blocks**: Right Click
- **Attack**: X key or Left Click on enemies

### Gameplay
1. Explore the world and mine different types of blocks (dirt, stone, wood, etc.)
2. Collect resources to build structures
3. Battle enemies like slimes and zombies
4. Build defensive structures to protect yourself
5. Try not to fall off the world or into dangerous areas

## File Structure

```
terraria-game/
├── index.html      # Main HTML page
├── style.css       # Styling for the game
├── game.js         # Main game logic
└── README.md       # This file
```

## Technologies Used

- HTML5 Canvas for rendering
- JavaScript for game logic
- CSS for UI styling

## Browser Compatibility

This game should work in all modern browsers that support HTML5 Canvas.

## Development

The game is implemented as a single-page application with all logic contained in the JavaScript file. The world is generated procedurally with different biomes, underground caves, and ore deposits.

## Known Issues

- Collision detection could be more precise
- Enemy pathfinding is basic
- No save/load functionality
- Limited block and item variety

## Future Enhancements

- Add more block types and items
- Implement a day/night cycle
- Add more enemy types and bosses
- Create tools with different mining speeds
- Add crafting system
- Implement NPCs