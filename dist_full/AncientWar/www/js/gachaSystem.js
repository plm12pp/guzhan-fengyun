const GachaSystem = {
    pullSingle(pityCount = 0) {
        const rand = Math.random() * 100;
        let rarity;
        let cumulative = 0;
        const config = GameData.gachaConfig;

        if (pityCount >= config.guaranteedLegendary) {
            rarity = 'legendary';
        } else if (pityCount >= config.guaranteedEpic) {
            if (rand < 50) {
                rarity = 'epic';
            } else {
                rarity = 'legendary';
            }
        } else {
            for (const [r, rc] of Object.entries(GameData.rarityConfig)) {
                cumulative += rc.dropRate;
                if (rand < cumulative) {
                    rarity = r;
                    break;
                }
            }
            if (!rarity) rarity = 'common';
        }

        const unitsOfRarity = Object.values(GameData.units).filter(u => u.rarity === rarity);
        const unit = unitsOfRarity[Math.floor(Math.random() * unitsOfRarity.length)];
        return unit.id;
    },

    pullTen(currentPity = 0) {
        const results = [];
        let pity = currentPity;
        let hasRareOrAbove = false;

        for (let i = 0; i < 10; i++) {
            const unitId = this.pullSingle(pity);
            results.push(unitId);
            const unit = GameData.units[unitId];
            
            if (unit.rarity === 'legendary') {
                pity = 0;
                hasRareOrAbove = true;
            } else if (unit.rarity === 'epic') {
                pity = 0;
                hasRareOrAbove = true;
            } else {
                pity++;
            }
            
            if (unit.rarity !== 'common') hasRareOrAbove = true;
        }

        if (!hasRareOrAbove) {
            const rareUnits = Object.values(GameData.units).filter(u => u.rarity === 'rare');
            const rareUnit = rareUnits[Math.floor(Math.random() * rareUnits.length)];
            results[results.length - 1] = rareUnit.id;
        }

        return { results, pity };
    }
};

const SaveSystem = {
    STORAGE_KEY: 'ancient_war_save',

    getDefaultSave() {
        return {
            coins: 500,
            currentLevel: 1,
            maxLevel: 1,
            units: {},
            pityCount: 0,
            totalPulls: 0
        };
    },

    load() {
        try {
            const saved = localStorage.getItem(this.STORAGE_KEY);
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (e) {
            console.error('Failed to load save:', e);
        }
        return this.getDefaultSave();
    },

    save(data) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
            console.error('Failed to save:', e);
        }
    },

    addUnit(saveData, unitId) {
        if (!saveData.units[unitId]) {
            saveData.units[unitId] = {
                count: 1,
                stars: 1
            };
        } else {
            saveData.units[unitId].count++;
        }
        return saveData;
    },

    starUp(saveData, unitId) {
        const unitData = saveData.units[unitId];
        if (!unitData) return false;
        const cost = unitData.stars;
        if (unitData.stars >= 5) return false;
        if (unitData.count < cost) return false;

        unitData.count -= cost;
        unitData.stars++;
        return true;
    },

    getUnitCount(saveData, unitId) {
        return saveData.units[unitId]?.count || 0;
    },

    getUnitStars(saveData, unitId) {
        return saveData.units[unitId]?.stars || 1;
    },

    spendCoins(saveData, amount) {
        if (saveData.coins >= amount) {
            saveData.coins -= amount;
            return true;
        }
        return false;
    },

    addCoins(saveData, amount) {
        saveData.coins += amount;
    },

    resetProgress(saveData) {
        const newLevel = LevelSystem.getResetLevelOnLoss(saveData.currentLevel);
        saveData.currentLevel = newLevel;
        return saveData;
    },

    advanceLevel(saveData) {
        saveData.currentLevel++;
        if (saveData.currentLevel > saveData.maxLevel) {
            saveData.maxLevel = saveData.currentLevel;
        }
        return saveData;
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { GachaSystem, SaveSystem };
}
