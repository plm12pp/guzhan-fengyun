const FormationSystem = {
    checkPlacement(gridX, gridY, unitId, occupiedCells, area = 'player') {
        const unit = GameData.units[unitId];
        if (!unit) return false;
        const grid = GameData.gridConfig;
        const playerAreaStart = Math.floor(grid.rows / 2) + grid.riverRows;

        if (gridX < 0 || gridX + unit.size.w > grid.cols) return false;
        if (gridY < 0 || gridY + unit.size.h > grid.rows) return false;

        if (area === 'player') {
            if (gridY < playerAreaStart) return false;
        } else {
            const enemyAreaEnd = Math.floor(grid.rows / 2) - 1;
            if (gridY + unit.size.h > enemyAreaEnd + 1) return false;
        }

        for (let dx = 0; dx < unit.size.w; dx++) {
            for (let dy = 0; dy < unit.size.h; dy++) {
                const key = `${gridX + dx},${gridY + dy}`;
                if (occupiedCells.has(key)) return false;
            }
        }

        return true;
    },

    placeUnit(placedUnits, unitId, stars, gridX, gridY) {
        const unit = GameData.units[unitId];
        const occupied = this.getOccupiedCells(placedUnits);

        if (!this.checkPlacement(gridX, gridY, unitId, occupied)) {
            return null;
        }

        const newUnit = {
            id: Math.random().toString(36).substr(2, 9),
            unitId,
            stars,
            gridX,
            gridY
        };

        return [...placedUnits, newUnit];
    },

    removeUnit(placedUnits, unitInstanceId) {
        return placedUnits.filter(u => u.id !== unitInstanceId);
    },

    getOccupiedCells(placedUnits) {
        const cells = new Set();
        for (const unit of placedUnits) {
            const unitData = GameData.units[unit.unitId];
            for (let dx = 0; dx < unitData.size.w; dx++) {
                for (let dy = 0; dy < unitData.size.h; dy++) {
                    cells.add(`${unit.gridX + dx},${unit.gridY + dy}`);
                }
            }
        }
        return cells;
    },

    canAddMoreUnits(placedUnits) {
        return placedUnits.length < GameData.levelConfig.maxUnits;
    },

    meetsMinUnits(placedUnits) {
        return placedUnits.length >= GameData.levelConfig.minUnits;
    },

    convertToBattleUnits(placedUnits, team) {
        return placedUnits.map(u => {
            const unit = GameData.units[u.unitId];
            return BattleSystem.createBattleUnit(
                u.unitId,
                u.stars,
                team,
                u.gridX,
                u.gridY,
                u.id
            );
        });
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = FormationSystem;
}
