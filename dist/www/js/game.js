const Game = {
    state: null,
    currentScreen: 'menu',
    selectedUnit: null,
    placedUnits: [],
    enemyUnits: [],
    battleUnits: { player: [], enemy: [] },
    playerLives: 3,
    enemyLives: 3,
    battleRunning: false,
    battleSpeed: 1,
    battlePaused: false,
    battleAnimation: null,
    canvas: null,
    ctx: null,

    init() {
        this.state = SaveSystem.load();
        this.giveStarterUnits();
        this.updateAllUI();
    },

    giveStarterUnits() {
        const starters = ['dao_bing', 'chang_qiang', 'gong_bing', 'dun_bing'];
        let hasStarters = true;
        for (const id of starters) {
            if (!this.state.units[id]) {
                hasStarters = false;
                break;
            }
        }
        if (!hasStarters) {
            for (const id of starters) {
                SaveSystem.addUnit(this.state, id);
                SaveSystem.addUnit(this.state, id);
            }
            SaveSystem.save(this.state);
        }
    },

    showScreen(screenName) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const screenMap = {
            'menu': 'main-menu',
            'shop': 'shop-screen',
            'collection': 'collection-screen',
            'formation': 'formation-screen',
            'battle': 'battle-screen'
        };
        const screenId = screenMap[screenName] || screenName;
        document.getElementById(screenId).classList.add('active');
        this.currentScreen = screenName;

        if (screenName === 'menu') this.updateMenuUI();
        if (screenName === 'shop') this.updateShopUI();
        if (screenName === 'collection') this.updateCollectionUI();
    },

    updateAllUI() {
        this.updateMenuUI();
    },

    updateMenuUI() {
        document.getElementById('menu-level').textContent = this.state.currentLevel;
        document.getElementById('menu-max-level').textContent = this.state.maxLevel;
    },

    updateShopUI() {
        document.getElementById('shop-coins').textContent = this.state.coins;
        this.renderMyUnits();
    },

    updateCollectionUI() {
        const grid = document.getElementById('all-units-grid');
        grid.innerHTML = '';
        for (const [id, unit] of Object.entries(GameData.units)) {
            const owned = this.state.units[id];
            const card = document.createElement('div');
            card.className = `unit-card ${owned ? '' : 'locked'}`;
            card.onclick = () => this.showUnitDetail(id);
            const rarity = GameData.rarityConfig[unit.rarity];
            card.innerHTML = `
                <div class="unit-icon rarity-${unit.rarity}" style="background: ${unit.color}20; color: ${unit.color};">
                    ${owned ? unit.symbol : '?'}
                </div>
                <div class="unit-name">${owned ? unit.name : '???'}</div>
                <div class="unit-count" style="color: ${rarity.color};">${rarity.name}</div>
            `;
            grid.appendChild(card);
        }
    },

    renderMyUnits() {
        const grid = document.getElementById('my-units-grid');
        grid.innerHTML = '';
        const ownedUnits = Object.entries(this.state.units);
        if (ownedUnits.length === 0) {
            grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: #666; padding: 40px;">还没有兵种，快去招募吧！</div>';
            return;
        }
        for (const [id, data] of ownedUnits) {
            const unit = GameData.units[id];
            if (!unit) continue;
            const rarity = GameData.rarityConfig[unit.rarity];
            const card = document.createElement('div');
            card.className = 'unit-card';
            card.onclick = () => this.showUnitDetail(id);
            let starsHtml = '';
            for (let i = 0; i < 5; i++) {
                starsHtml += `<span class="star ${i < data.stars ? '' : 'empty'}">★</span>`;
            }
            card.innerHTML = `
                <div class="unit-icon rarity-${unit.rarity}" style="background: ${unit.color}20; color: ${unit.color};">
                    ${unit.symbol}
                </div>
                <div class="unit-name">${unit.name}</div>
                <div class="stars">${starsHtml}</div>
                <div class="unit-count">数量: ${data.count}</div>
            `;
            grid.appendChild(card);
        }
    },

    showUnitDetail(unitId) {
        const unit = GameData.units[unitId];
        const owned = this.state.units[unitId];
        if (!owned) return;

        const stats = BattleSystem.calculateStats(unitId, owned.stars);
        const rarity = GameData.rarityConfig[unit.rarity];
        const starUpCost = owned.stars;
        const canStarUp = owned.stars < 5 && owned.count >= starUpCost;

        let counterNames = unit.counter.map(id => GameData.units[id]?.name).filter(Boolean).join('、');
        let weakNames = unit.weakTo.map(id => GameData.units[id]?.name).filter(Boolean).join('、');

        let starsHtml = '';
        for (let i = 0; i < 5; i++) {
            starsHtml += `<span class="star ${i < owned.stars ? '' : 'empty'}">★</span>`;
        }

        const modal = document.createElement('div');
        modal.className = 'unit-detail-modal';
        modal.onclick = (e) => {
            if (e.target === modal) modal.remove();
        };
        modal.innerHTML = `
            <div class="unit-detail-content">
                <div class="unit-detail-header">
                    <div class="unit-detail-icon rarity-${unit.rarity}" style="background: ${unit.color}20; color: ${unit.color};">
                        ${unit.symbol}
                    </div>
                    <div class="unit-detail-info">
                        <h3>${unit.name}</h3>
                        <div class="rarity" style="color: ${rarity.color};">${rarity.name} · ${unit.dynasty}</div>
                        <div class="stars">${starsHtml}</div>
                    </div>
                </div>
                <div class="unit-description">${unit.description}</div>
                <div class="unit-stats">
                    <div class="stat-item">
                        <div class="stat-label">生命</div>
                        <div class="stat-value" style="color: #22c55e;">${stats.hp}</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-label">攻击</div>
                        <div class="stat-value" style="color: #e94560;">${stats.atk}</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-label">防御</div>
                        <div class="stat-value" style="color: #3B82F6;">${stats.def}</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-label">速度</div>
                        <div class="stat-value" style="color: #f5af19;">${stats.speed}</div>
                    </div>
                </div>
                <div class="counter-info">
                    <div class="counter-text">克制: ${counterNames || '无'}</div>
                </div>
                <div class="counter-info">
                    <div class="weak-text">被克: ${weakNames || '无'}</div>
                </div>
                <div style="font-size: 13px; color: #8892b0; margin-top: 8px;">
                    占位: ${unit.size.w}x${unit.size.h} | 数量: ${owned.count}
                </div>
                <div class="star-up-section">
                    <div class="star-up-info">
                        ${owned.stars >= 5 ? '已满星' : `升星需要: ${starUpCost} 个同名兵种`}
                    </div>
                    <button class="btn btn-gold" ${canStarUp ? '' : 'disabled'} onclick="Game.starUpUnit('${unitId}')">
                        升星
                    </button>
                </div>
                <button class="btn" style="margin-top: 12px; width: 100%;" onclick="this.closest('.unit-detail-modal').remove()">关闭</button>
            </div>
        `;
        document.body.appendChild(modal);
    },

    starUpUnit(unitId) {
        if (SaveSystem.starUp(this.state, unitId)) {
            SaveSystem.save(this.state);
            document.querySelector('.unit-detail-modal')?.remove();
            this.updateShopUI();
        }
    },

    pullSingle() {
        if (!SaveSystem.spendCoins(this.state, GameData.gachaConfig.singleCost)) {
            alert('金币不足！');
            return;
        }
        const unitId = GachaSystem.pullSingle(this.state.pityCount);
        const unit = GameData.units[unitId];
        
        if (unit.rarity === 'legendary' || unit.rarity === 'epic') {
            this.state.pityCount = 0;
        } else {
            this.state.pityCount++;
        }
        this.state.totalPulls++;

        SaveSystem.addUnit(this.state, unitId);
        SaveSystem.save(this.state);

        this.showGachaResult([unitId]);
        this.updateShopUI();
    },

    pullTen() {
        if (!SaveSystem.spendCoins(this.state, GameData.gachaConfig.tenCost)) {
            alert('金币不足！');
            return;
        }
        const { results, pity } = GachaSystem.pullTen(this.state.pityCount);
        
        this.state.pityCount = pity;
        this.state.totalPulls += 10;

        for (const id of results) {
            SaveSystem.addUnit(this.state, id);
        }
        SaveSystem.save(this.state);

        this.showGachaResult(results);
        this.updateShopUI();
    },

    showGachaResult(unitIds) {
        const resultDiv = document.getElementById('gacha-result');
        resultDiv.style.display = 'grid';
        resultDiv.innerHTML = '';
        unitIds.forEach((id, index) => {
            const unit = GameData.units[id];
            const item = document.createElement('div');
            item.className = `gacha-item rarity-${unit.rarity}`;
            item.style.animationDelay = `${index * 0.1}s`;
            item.innerHTML = `
                <div class="gacha-item-icon" style="background: ${unit.color}20; color: ${unit.color};">
                    ${unit.symbol}
                </div>
                <div class="gacha-item-name">${unit.name}</div>
            `;
            resultDiv.appendChild(item);
        });
    },

    startBattle() {
        this.placedUnits = [];
        this.selectedUnit = null;
        this.enemyUnits = LevelSystem.generateEnemyFormation(this.state.currentLevel);
        this.showScreen('formation');
        this.renderFormationScreen();
    },

    cancelBattle() {
        this.showScreen('menu');
    },

    renderFormationScreen() {
        document.getElementById('formation-level').textContent = this.state.currentLevel;
        document.getElementById('formation-coins').textContent = this.state.coins;

        const battlefield = document.getElementById('battlefield');
        const grid = GameData.gridConfig;
        const cellSize = this.getCellSize();
        const width = grid.cols * cellSize;
        const height = grid.rows * cellSize;

        battlefield.style.width = width + 'px';
        battlefield.style.height = height + 'px';
        battlefield.innerHTML = '';

        const halfRows = Math.floor(grid.rows / 2);
        const playerStart = halfRows + grid.riverRows;

        for (let y = 0; y < grid.rows; y++) {
            for (let x = 0; x < grid.cols; x++) {
                const cell = document.createElement('div');
                cell.className = 'grid-cell';
                cell.style.left = x * cellSize + 'px';
                cell.style.top = y * cellSize + 'px';
                cell.style.width = cellSize + 'px';
                cell.style.height = cellSize + 'px';

                if (y >= playerStart) {
                    cell.classList.add('player-zone');
                    cell.onclick = () => this.onGridCellClick(x, y);
                } else if (y < halfRows - 0) {
                    cell.classList.add('enemy-zone');
                } else {
                    cell.classList.add('river');
                }

                cell.dataset.x = x;
                cell.dataset.y = y;
                battlefield.appendChild(cell);
            }
        }

        this.renderEnemyUnits(battlefield, cellSize);
        this.renderPlacedUnits(battlefield, cellSize);
        this.renderUnitSelector();
        this.updatePlacedCount();
    },

    getCellSize() {
        const grid = GameData.gridConfig;
        const maxWidth = Math.min(window.innerWidth - 40, 480);
        const maxHeight = Math.min(window.innerHeight - 350, 600);
        const sizeByW = Math.floor(maxWidth / grid.cols);
        const sizeByH = Math.floor(maxHeight / grid.rows);
        return Math.min(sizeByW, sizeByH, 40);
    },

    renderEnemyUnits(battlefield, cellSize) {
        for (const eu of this.enemyUnits) {
            const unit = GameData.units[eu.unitId];
            const el = document.createElement('div');
            el.className = 'placed-unit enemy';
            el.style.left = eu.gridX * cellSize + 'px';
            el.style.top = eu.gridY * cellSize + 'px';
            el.style.width = unit.size.w * cellSize - 2 + 'px';
            el.style.height = unit.size.h * cellSize - 2 + 'px';
            el.style.background = unit.color + '40';
            el.style.color = unit.color;
            el.style.borderColor = '#e94560';
            el.textContent = unit.symbol;
            battlefield.appendChild(el);
        }
    },

    renderPlacedUnits(battlefield, cellSize) {
        for (const pu of this.placedUnits) {
            const unit = GameData.units[pu.unitId];
            const el = document.createElement('div');
            el.className = 'placed-unit player';
            el.style.left = pu.gridX * cellSize + 'px';
            el.style.top = pu.gridY * cellSize + 'px';
            el.style.width = unit.size.w * cellSize - 2 + 'px';
            el.style.height = unit.size.h * cellSize - 2 + 'px';
            el.style.background = unit.color + '40';
            el.style.color = unit.color;
            el.style.borderColor = '#667eea';
            el.textContent = unit.symbol;
            el.onclick = (e) => {
                e.stopPropagation();
                this.removePlacedUnit(pu.id);
            };
            battlefield.appendChild(el);
        }
    },

    renderUnitSelector() {
        const list = document.getElementById('unit-selector-list');
        list.innerHTML = '';
        const ownedUnits = Object.entries(this.state.units);
        if (ownedUnits.length === 0) {
            list.innerHTML = '<div style="color: #666; padding: 20px;">还没有兵种</div>';
            return;
        }
        for (const [id, data] of ownedUnits) {
            const unit = GameData.units[id];
            if (!unit) continue;
            const item = document.createElement('div');
            item.className = `selector-unit ${this.selectedUnit === id ? 'selected' : ''}`;
            item.onclick = () => this.selectUnit(id);
            item.innerHTML = `
                <div class="selector-unit-icon rarity-${unit.rarity}" style="background: ${unit.color}20; color: ${unit.color};">
                    ${unit.symbol}
                </div>
                <div class="selector-unit-name">${unit.name}</div>
                <div class="selector-unit-count">x${data.count} ★${data.stars}</div>
            `;
            list.appendChild(item);
        }
    },

    selectUnit(unitId) {
        const data = this.state.units[unitId];
        const placedOfType = this.placedUnits.filter(u => u.unitId === unitId).length;
        if (placedOfType >= data.count) {
            alert('该兵种数量不足！');
            return;
        }
        this.selectedUnit = unitId;
        this.renderUnitSelector();
    },

    onGridCellClick(x, y) {
        if (!this.selectedUnit) return;
        if (!FormationSystem.canAddMoreUnits(this.placedUnits)) {
            alert('已达到最大放置数量！');
            return;
        }

        const occupied = FormationSystem.getOccupiedCells(this.placedUnits);
        if (FormationSystem.checkPlacement(x, y, this.selectedUnit, occupied)) {
            const unitData = this.state.units[this.selectedUnit];
            this.placedUnits.push({
                id: Math.random().toString(36).substr(2, 9),
                unitId: this.selectedUnit,
                stars: unitData.stars,
                gridX: x,
                gridY: y
            });
            this.renderFormationScreen();
        }
    },

    removePlacedUnit(unitId) {
        this.placedUnits = this.placedUnits.filter(u => u.id !== unitId);
        this.renderFormationScreen();
    },

    updatePlacedCount() {
        document.getElementById('placed-count').textContent = this.placedUnits.length;
        const canStart = FormationSystem.meetsMinUnits(this.placedUnits);
        document.getElementById('start-battle-btn').disabled = !canStart;
    },

    startBattlePhase() {
        if (!FormationSystem.meetsMinUnits(this.placedUnits)) {
            alert('至少需要放置5个兵种！');
            return;
        }

        this.playerLives = GameData.levelConfig.maxLives;
        this.enemyLives = GameData.levelConfig.maxLives;
        this.battleSpeed = 1;
        this.battlePaused = false;

        this.showScreen('battle');
        this.initBattleCanvas();
        this.startRound();
    },

    initBattleCanvas() {
        this.canvas = document.getElementById('battle-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        const grid = GameData.gridConfig;
        const cellSize = this.getCellSize();
        this.canvas.width = grid.cols * cellSize;
        this.canvas.height = grid.rows * cellSize;
        this.cellSize = cellSize;
    },

    startRound() {
        this.battleUnits.player = FormationSystem.convertToBattleUnits(
            JSON.parse(JSON.stringify(this.placedUnits)),
            'player'
        );

        const enemyConfigs = LevelSystem.generateEnemyFormation(this.state.currentLevel);
        this.battleUnits.enemy = FormationSystem.convertToBattleUnits(enemyConfigs, 'enemy');

        this.updateLivesUI();
        this.battleRunning = true;
        this.battlePaused = false;
        document.getElementById('battle-status').textContent = '战斗中...';
        
        this.lastBattleTime = performance.now();
        this.battleLoop();
    },

    battleLoop() {
        if (!this.battleRunning) return;
        
        if (this.battlePaused) {
            this.battleAnimation = requestAnimationFrame(() => this.battleLoop());
            return;
        }

        const now = performance.now();
        let deltaTime = (now - this.lastBattleTime) * this.battleSpeed;
        this.lastBattleTime = now;

        const allUnits = [...this.battleUnits.player, ...this.battleUnits.enemy];
        allUnits.sort((a, b) => b.speed - a.speed);

        for (const unit of allUnits) {
            if (!unit.alive) continue;
            const allies = unit.team === 'player' ? this.battleUnits.player : this.battleUnits.enemy;
            const enemies = unit.team === 'player' ? this.battleUnits.enemy : this.battleUnits.player;
            BattleSystem.updateBattleUnit(unit, allies, enemies, deltaTime, this.cellSize);
        }

        this.renderBattle();
        this.checkBattleEnd();

        this.battleAnimation = requestAnimationFrame(() => this.battleLoop());
    },

    renderBattle() {
        const ctx = this.ctx;
        const grid = GameData.gridConfig;
        const cellSize = this.cellSize;

        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        const halfRows = Math.floor(grid.rows / 2);
        const playerStart = halfRows + grid.riverRows;

        ctx.fillStyle = 'rgba(233, 69, 96, 0.1)';
        ctx.fillRect(0, 0, this.canvas.width, halfRows * cellSize);

        ctx.fillStyle = 'rgba(30, 58, 95, 0.5)';
        ctx.fillRect(0, halfRows * cellSize, this.canvas.width, grid.riverRows * cellSize);

        ctx.fillStyle = 'rgba(102, 126, 234, 0.1)';
        ctx.fillRect(0, playerStart * cellSize, this.canvas.width, (grid.rows - playerStart) * cellSize);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= grid.cols; x++) {
            ctx.beginPath();
            ctx.moveTo(x * cellSize, 0);
            ctx.lineTo(x * cellSize, this.canvas.height);
            ctx.stroke();
        }
        for (let y = 0; y <= grid.rows; y++) {
            ctx.beginPath();
            ctx.moveTo(0, y * cellSize);
            ctx.lineTo(this.canvas.width, y * cellSize);
            ctx.stroke();
        }

        for (const unit of [...this.battleUnits.player, ...this.battleUnits.enemy]) {
            if (!unit.alive) continue;
            const unitData = GameData.units[unit.unitId];
            const w = unitData.size.w * cellSize - 4;
            const h = unitData.size.h * cellSize - 4;

            ctx.fillStyle = unit.team === 'player' ? 
                unitData.color + '60' : unitData.color + '40';
            ctx.strokeStyle = unit.team === 'player' ? '#667eea' : '#e94560';
            ctx.lineWidth = 2;

            const x = unit.x - w / 2;
            const y = unit.y - h / 2;

            ctx.fillRect(x, y, w, h);
            ctx.strokeRect(x, y, w, h);

            ctx.fillStyle = unitData.color;
            ctx.font = `bold ${Math.floor(cellSize * 0.5)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(unitData.symbol, unit.x, unit.y);

            const hpPercent = unit.hp / unit.maxHp;
            const barWidth = w * 0.8;
            const barHeight = 4;
            const barX = unit.x - barWidth / 2;
            const barY = y - 8;

            ctx.fillStyle = '#333';
            ctx.fillRect(barX, barY, barWidth, barHeight);

            ctx.fillStyle = hpPercent > 0.3 ? '#22c55e' : '#e94560';
            ctx.fillRect(barX, barY, barWidth * hpPercent, barHeight);
        }
    },

    checkBattleEnd() {
        const playerAlive = this.battleUnits.player.some(u => u.alive);
        const enemyAlive = this.battleUnits.enemy.some(u => u.alive);

        if (!playerAlive) {
            this.playerLives--;
            if (this.playerLives <= 0) {
                this.endBattle('enemy');
            } else {
                document.getElementById('battle-status').textContent = '我方败北 - 重新布阵...';
                setTimeout(() => this.startRound(), 1500);
            }
        } else if (!enemyAlive) {
            this.enemyLives--;
            if (this.enemyLives <= 0) {
                this.endBattle('player');
            } else {
                document.getElementById('battle-status').textContent = '敌方败北 - 准备下一轮...';
                setTimeout(() => this.startRound(), 1500);
            }
        }
    },

    updateLivesUI() {
        const playerLivesDiv = document.getElementById('player-lives');
        const enemyLivesDiv = document.getElementById('enemy-lives');
        const maxLives = GameData.levelConfig.maxLives;

        playerLivesDiv.innerHTML = '';
        for (let i = 0; i < maxLives; i++) {
            const life = document.createElement('div');
            life.className = `life-icon ${i < this.playerLives ? '' : 'empty'}`;
            life.style.background = i < this.playerLives ? '#667eea' : '#333';
            playerLivesDiv.appendChild(life);
        }

        enemyLivesDiv.innerHTML = '';
        for (let i = 0; i < maxLives; i++) {
            const life = document.createElement('div');
            life.className = `life-icon ${i < this.enemyLives ? '' : 'empty'}`;
            enemyLivesDiv.appendChild(life);
        }

        document.getElementById('battle-level').textContent = this.state.currentLevel;
    },

    endBattle(winner) {
        this.battleRunning = false;
        cancelAnimationFrame(this.battleAnimation);

        const won = winner === 'player';
        const reward = LevelSystem.calculateReward(this.state.currentLevel, won);
        SaveSystem.addCoins(this.state, reward);

        if (won) {
            SaveSystem.advanceLevel(this.state);
        } else {
            SaveSystem.resetProgress(this.state);
        }

        SaveSystem.save(this.state);

        this.showResultModal(won, reward);
    },

    showResultModal(won, reward) {
        const modal = document.createElement('div');
        modal.className = 'result-modal';
        modal.innerHTML = `
            <div class="result-content">
                <div class="result-title ${won ? 'win' : 'lose'}">
                    ${won ? '胜利！' : '战败'}
                </div>
                <div style="color: #8892b0; margin-bottom: 10px;">
                    第 ${this.state.currentLevel - (won ? 1 : 0)} 关
                </div>
                <div class="result-reward">
                    💰 获得 ${reward} 金币
                </div>
                <div style="color: #a0aec0; font-size: 14px; margin-bottom: 20px;">
                    ${won ? `进入第 ${this.state.currentLevel} 关` : `重置到第 ${this.state.currentLevel} 关`}
                </div>
                <button class="btn btn-gold" onclick="Game.closeResultAndReturn()">
                    ${won ? '继续挑战' : '返回主菜单'}
                </button>
            </div>
        `;
        document.body.appendChild(modal);
    },

    closeResultAndReturn() {
        document.querySelector('.result-modal')?.remove();
        this.showScreen('menu');
    },

    speedUpBattle() {
        const speeds = [1, 2, 3];
        const idx = speeds.indexOf(this.battleSpeed);
        this.battleSpeed = speeds[(idx + 1) % speeds.length];
        document.getElementById('speed-btn').textContent = `加速 x${this.battleSpeed}`;
    },

    pauseBattle() {
        this.battlePaused = !this.battlePaused;
        document.getElementById('pause-btn').textContent = this.battlePaused ? '继续' : '暂停';
        document.getElementById('battle-status').textContent = this.battlePaused ? '已暂停' : '战斗中...';
    }
};

window.addEventListener('load', () => {
    Game.init();
});

window.addEventListener('resize', () => {
    if (Game.currentScreen === 'formation') {
        Game.renderFormationScreen();
    }
});
