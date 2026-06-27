const BattleSystem = {
    calculateStats(unitId, stars = 1) {
        const unit = GameData.units[unitId];
        if (!unit) return null;
        const rarity = GameData.rarityConfig[unit.rarity];
        const starMultiplier = 1 + rarity.starBonus * (stars - 1);
        return {
            hp: Math.floor(unit.baseHp * starMultiplier),
            atk: Math.floor(unit.baseAtk * starMultiplier),
            def: Math.floor(unit.baseDef * starMultiplier),
            speed: unit.speed,
            range: unit.range || 1
        };
    },

    calculateDamage(attacker, defender, attackerUnitId, defenderUnitId) {
        const attackerUnit = GameData.units[attackerUnitId];
        const defenderUnit = GameData.units[defenderUnitId];
        let damage = Math.max(1, attacker.atk - defender.def * 0.5);
        if (attackerUnit.counter.includes(defenderUnitId)) {
            damage *= 1.5;
        }
        if (attackerUnit.weakTo.includes(defenderUnitId)) {
            damage *= 0.7;
        }
        return Math.floor(damage);
    },

    createBattleUnit(unitId, stars, team, gridX, gridY, id) {
        const unit = GameData.units[unitId];
        const stats = this.calculateStats(unitId, stars);
        return {
            id: id || Math.random().toString(36).substr(2, 9),
            unitId: unitId,
            stars: stars,
            team: team,
            gridX: gridX,
            gridY: gridY,
            x: gridX * GameData.gridConfig.cellSize + GameData.gridConfig.cellSize / 2,
            y: gridY * GameData.gridConfig.cellSize + GameData.gridConfig.cellSize / 2,
            hp: stats.hp,
            maxHp: stats.hp,
            atk: stats.atk,
            def: stats.def,
            speed: stats.speed,
            range: stats.range,
            size: unit.size,
            attackCooldown: 0,
            moveTarget: null,
            attackTarget: null,
            alive: true
        };
    },

    getDistance(unit1, unit2) {
        const dx = unit1.x - unit2.x;
        const dy = unit1.y - unit2.y;
        return Math.sqrt(dx * dx + dy * dy);
    },

    findNearestEnemy(unit, enemies) {
        let nearest = null;
        let minDist = Infinity;
        for (const enemy of enemies) {
            if (!enemy.alive) continue;
            const dist = this.getDistance(unit, enemy);
            if (dist < minDist) {
                minDist = dist;
                nearest = enemy;
            }
        }
        return nearest;
    },

    updateBattleUnit(unit, allies, enemies, deltaTime, cellSize) {
        if (!unit.alive) return;
        if (unit.attackCooldown > 0) {
            unit.attackCooldown -= deltaTime;
        }
        const target = this.findNearestEnemy(unit, enemies);
        if (!target) return;
        const range = unit.range * cellSize;
        const dist = this.getDistance(unit, target);
        if (dist <= range) {
            if (unit.attackCooldown <= 0) {
                const damage = this.calculateDamage(unit, target, unit.unitId, target.unitId);
                target.hp -= damage;
                if (target.hp <= 0) {
                    target.alive = false;
                }
                unit.attackCooldown = 1000 / unit.speed;
            }
        } else {
            const dx = target.x - unit.x;
            const dy = target.y - unit.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            if (len > 0) {
                const moveSpeed = unit.speed * cellSize * deltaTime / 1000;
                unit.x += (dx / len) * moveSpeed;
                unit.y += (dy / len) * moveSpeed;
            }
        }
    },

    simulateBattle(playerUnits, enemyUnits, onUpdate, onComplete) {
        const cellSize = GameData.gridConfig.cellSize;
        let running = true;
        let lastTime = performance.now();

        function gameLoop() {
            if (!running) return;
            const now = performance.now();
            const deltaTime = now - lastTime;
            lastTime = now;

            const allUnits = [...playerUnits, ...enemyUnits];
            allUnits.sort((a, b) => b.speed - a.speed);

            for (const unit of allUnits) {
                if (!unit.alive) continue;
                const allies = unit.team === 'player' ? playerUnits : enemyUnits;
                const enemies = unit.team === 'player' ? enemyUnits : playerUnits;
                BattleSystem.updateBattleUnit(unit, allies, enemies, deltaTime, cellSize);
            }

            if (onUpdate) onUpdate(playerUnits, enemyUnits);

            const playerAlive = playerUnits.some(u => u.alive);
            const enemyAlive = enemyUnits.some(u => u.alive);

            if (!playerAlive || !enemyAlive) {
                running = false;
                if (onComplete) onComplete(playerAlive ? 'player' : 'enemy');
                return;
            }

            requestAnimationFrame(gameLoop);
        }

        gameLoop();

        return {
            stop: () => { running = false; }
        };
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = BattleSystem;
}
