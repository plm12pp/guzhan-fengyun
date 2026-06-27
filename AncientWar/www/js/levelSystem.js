const LevelSystem = {
    getCurrentLevel(playerLevel) {
        return playerLevel;
    },

    getEnemyStrength(level) {
        return GameData.levelConfig.baseEnemyStrength * 
               Math.pow(GameData.levelConfig.strengthMultiplier, level - 1);
    },

    calculateResetLevel(currentLevel) {
        const interval = GameData.levelConfig.resetInterval;
        const offset = GameData.levelConfig.resetOffset;
        const cycle = Math.floor((currentLevel - 1) / interval);
        if (cycle > 0 && currentLevel % interval === 1) {
            return (cycle - 1) * offset + offset + 1;
        }
        return currentLevel;
    },

    getResetLevelOnLoss(currentLevel) {
        const interval = GameData.levelConfig.resetInterval;
        const offset = GameData.levelConfig.resetOffset;
        if (currentLevel > interval) {
            const cycle = Math.floor((currentLevel - 1) / interval);
            return cycle * offset + 1;
        }
        return 1;
    },

    generateEnemyUnits(level) {
        const strength = this.getEnemyStrength(level);
        const units = [];
        const unitPool = Object.keys(GameData.units);
        const numUnits = Math.min(10, 5 + Math.floor(level / 3));
        let totalCost = 0;
        const maxCost = Math.floor(5 + level * 1.5);

        for (let i = 0; i < numUnits; i++) {
            const availableUnits = unitPool.filter(id => {
                const unit = GameData.units[id];
                return totalCost + unit.cost <= maxCost;
            });
            if (availableUnits.length === 0) break;

            let unitId;
            const rand = Math.random();
            if (level >= 10 && rand < 0.1) {
                const legendary = availableUnits.filter(id => GameData.units[id].rarity === 'legendary');
                if (legendary.length > 0) {
                    unitId = legendary[Math.floor(Math.random() * legendary.length)];
                }
            } else if (level >= 5 && rand < 0.3) {
                const epics = availableUnits.filter(id => GameData.units[id].rarity === 'epic');
                if (epics.length > 0) {
                    unitId = epics[Math.floor(Math.random() * epics.length)];
                }
            } else if (rand < 0.5) {
                const rares = availableUnits.filter(id => GameData.units[id].rarity === 'rare');
                if (rares.length > 0) {
                    unitId = rares[Math.floor(Math.random() * rares.length)];
                }
            }

            if (!unitId) {
                const commons = availableUnits.filter(id => GameData.units[id].rarity === 'common');
                if (commons.length > 0) {
                    unitId = commons[Math.floor(Math.random() * commons.length)];
                } else {
                    unitId = availableUnits[Math.floor(Math.random() * availableUnits.length)];
                }
            }

            const unit = GameData.units[unitId];
            totalCost += unit.cost;

            const stars = Math.min(5, 1 + Math.floor(level / 5) + (Math.random() < 0.3 ? 1 : 0));
            units.push({ unitId, stars });
        }

        return units;
    },

    generateEnemyFormation(level) {
        const unitConfigs = this.generateEnemyUnits(level);
        const grid = GameData.gridConfig;
        const placedUnits = [];
        const occupiedCells = new Set();
        const enemyAreaRows = Math.floor(grid.rows / 2) - 1;
        let x, y;

        for (let i = 0; i < unitConfigs.length; i++) {
            const config = unitConfigs[i];
            const unit = GameData.units[config.unitId];
            let placed = false;
            let attempts = 0;

            while (!placed && attempts < 100) {
                x = Math.floor(Math.random() * (grid.cols - unit.size.w + 1));
                y = Math.floor(Math.random() * (enemyAreaRows - unit.size.h + 1));

                let canPlace = true;
                for (let dx = 0; dx < unit.size.w; dx++) {
                    for (let dy = 0; dy < unit.size.h; dy++) {
                        if (occupiedCells.has(`${x + dx},${y + dy}`)) {
                            canPlace = false;
                            break;
                        }
                    }
                    if (!canPlace) break;
                }

                if (canPlace) {
                    for (let dx = 0; dx < unit.size.w; dx++) {
                        for (let dy = 0; dy < unit.size.h; dy++) {
                            occupiedCells.add(`${x + dx},${y + dy}`);
                        }
                    }
                    placedUnits.push({
                        unitId: config.unitId,
                        stars: config.stars,
                        gridX: x,
                        gridY: y
                    });
                    placed = true;
                }
                attempts++;
            }
        }

        return placedUnits;
    },

    calculateReward(level, won) {
        const base = won ? GameData.rewards.winBase : GameData.rewards.loseBase;
        const bonus = level * GameData.rewards.levelMultiplier;
        return base + bonus;
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = LevelSystem;
}
