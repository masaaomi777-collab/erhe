// 游戏主类
class Game {
    constructor() {
        // Canvas 设置
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        
        // 游戏状态
        this.isRunning = false;
        this.paused = false;
        this.debug = false;
        
        // 关卡配置
        this.levelConfig = null; // 当前关卡配置
        this.directionChangesProcessed = []; // 已处理的朝向变化
        this.speedChangesProcessed = []; // 已处理的速度变化
        this.monsterRateChangesProcessed = []; // 已处理的怪物生成速率变化
        
        // 游戏时间（毫秒）
        this.totalGameTime = 300000; // 5 分钟
        this.gameTime = this.totalGameTime;
        this.lastFrameTime = 0;
        
        // Boss 战相关
        this.bossSpawned = false; // Boss 是否已生成
        this.bossKilled = false; // Boss 是否被击杀
        this.elite1Spawned = false; // 精英怪 1 是否已生成
        this.elite1Killed = false; // 精英怪 1 是否被击杀
        this.elite2Spawned = false; // 精英怪 2 是否已生成
        this.elite2Killed = false; // 精英怪 2 是否被击杀
        
        // 背景滚动（仅视觉效果）
        this.bgOffsetX = 0; // X 轴偏移
        this.bgOffsetY = 0; // Y 轴偏移
        this.bgScrollSpeed = 50; // 像素/秒
        this.normalScrollSpeed = 50; // 正常速度
        this.attackScrollSpeed = 10; // 被攻击时速度
        this.bgLoopDistance = 20000; // 每 20000 像素重置一次
        this.lastAttackTime = 0; // 城市最后受击时间
        
        // 游戏对象
        this.city = null;
        this.monsters = [];
        this.heroes = []; // 英雄单位列表
        this.monsterSpawner = null;
        this.elementGrid = null;
        this.skillSystem = null;
        
        // 游戏数据
        this.killCount = 0;
        this.killsForElement = 1; // 初始每击败 1 只怪物生成一个元素
        this.currentKillProgress = 0;
        this.maxKillsForElement = 10; // 最大需要击败 10 只怪物
        this.elementCostIncreaseRate = 0.1; // 每次获得元素后，成本增加 0.1
                
        // 新增：经验值和金币系统
        this.gold = 0; // 金币数量
        this.exp = 0; // 经验值
        
        // 元素合成/消除计数（用于增加格子）
        this.elementActionCount = 0; // 累计合成或消除的元素数
        this.actionsForNewCell = 5; // 每5个元素增加一个格子
        
        // 粒子和特效
        this.projectiles = [];
        this.areaEffects = []; // 范围效果列表
        
        // 宝箱系统
        this.chests = []; // 宝箱列表
        this.pendingRewards = []; // 暂存的奖励（当格子满时）
        
        // 绑定窗口事件
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // 初始化游戏
        this.init();
    }
    
    // 调整画布大小
    resizeCanvas() {
        const container = document.getElementById('game-container');
        const rect = container.getBoundingClientRect();
        
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        
        // 9:16 比例
        if (this.canvas.width / this.canvas.height > 9 / 16) {
            this.canvas.width = this.canvas.height * 9 / 16;
        } else {
            this.canvas.height = this.canvas.width * 16 / 9;
        }
    }
    
    // 初始化游戏
    init() {
        // 创建城市（屏幕中心靠上）
        this.city = new City(this, this.canvas.width / 2, this.canvas.height * 0.35);
        
        // 创建怪物生成器（必须先于 loadLevel 创建）
        this.monsterSpawner = new MonsterSpawner(this);
        
        // 加载关卡配置（会设置初始速度和怪物速率）
        this.loadLevel();
        
        // 创建元素格子
        this.elementGrid = new ElementGrid(this);
        
        // 创建技能系统
        this.skillSystem = new SkillSystem(this);
        
        // 初始生成几个元素
        for (let i = 0; i < 3; i++) {
            this.elementGrid.addRandomElement();
        }
        
        // 更新 UI
        this.updateUI();
    }
        
    // 加载关卡配置
    loadLevel() {
        this.levelConfig = LevelConfig.getLevel();
        this.directionChangesProcessed = [];
        this.speedChangesProcessed = [];
        this.monsterRateChangesProcessed = [];
            
        // 设置初始背景移动速度
        if (this.levelConfig.speedChanges && this.levelConfig.speedChanges.length > 0) {
            const initialSpeed = this.levelConfig.speedChanges[0].speed;
            this.normalScrollSpeed = initialSpeed;
            this.bgScrollSpeed = initialSpeed;
        } else {
            this.normalScrollSpeed = 50;
            this.bgScrollSpeed = 50;
        }
        
        // 设置初始怪物生成速率
        if (this.levelConfig.monsterRateChanges && this.levelConfig.monsterRateChanges.length > 0) {
            const initialRate = this.levelConfig.monsterRateChanges[0].rate;
            if (this.monsterSpawner) {
                this.monsterSpawner.spawnRateMultiplier = initialRate;
            }
        }
            
        console.log('加载关卡配置:', this.levelConfig.name);
        console.log('朝向变化配置:', this.levelConfig.directionChanges);
        console.log('速度变化配置:', this.levelConfig.speedChanges);
        console.log('怪物生成速率配置:', this.levelConfig.monsterRateChanges);
    }
        
    // 开始游戏
    start() {
        this.isRunning = true;
        this.lastFrameTime = performance.now();
        this.gameLoop();
    }
    
    // 游戏循环
    gameLoop() {
        if (!this.isRunning) {
            return;
        }
        
        const currentTime = performance.now();
        const deltaTime = currentTime - this.lastFrameTime;
        this.lastFrameTime = currentTime;
        
        // 更新
        if (!this.paused) {
            this.update(deltaTime, currentTime);
        } else {
            console.log('[PAUSE] 游戏暂停');
        }
        
        // 渲染
        this.render();
        
        // 继续循环
        requestAnimationFrame(() => this.gameLoop());
    }
    
    // 更新游戏
    update(deltaTime, currentTime) {
        // 如果游戏暂停，跳过所有更新（计时器、背景移动等都会停止）
        if (this.paused) return;
        
        // 更新游戏时间
        this.gameTime -= deltaTime;
        
        // 检查 Boss 战胜利条件
        if (this.bossSpawned && this.bossKilled) {
            this.gameOver(true);
            return;
        }
        
        // 检查时间胜利条件（仅在未生成 Boss 时）
        if (!this.bossSpawned && this.gameTime <= 0) {
            this.gameOver(true);
            return;
        }
        
        // 计算已流逝的时间（秒）
        const elapsedSeconds = (this.totalGameTime - this.gameTime) / 1000;
        
        // 检查是否生成 Boss（4 分 30 秒 = 270 秒）
        if (!this.bossSpawned && elapsedSeconds >= 270) {
            this.spawnBoss();
        }
        
        // 检查是否生成精英怪 1（1 分 30 秒 = 90 秒）
        if (!this.elite1Spawned && elapsedSeconds >= 90) {
            this.spawnElite1();
        }
        
        // 检查是否生成精英怪 2（3 分钟 = 180 秒）
        if (!this.elite2Spawned && elapsedSeconds >= 180) {
            this.spawnElite2();
        }
        
        // 根据关卡配置改变城市朝向
        this.updateCityDirection(elapsedSeconds);
        
        // 根据关卡配置更新怪物生成速率
        this.updateMonsterSpawnRate(elapsedSeconds);
        
        // 检查是否处于被攻击状态（2 秒内未受到攻击则恢复）
        const isUnderAttack = (currentTime - this.lastAttackTime <= 2000);
        
        if (!isUnderAttack) {
            this.bgScrollSpeed = this.normalScrollSpeed;
        } else {
            this.bgScrollSpeed = this.attackScrollSpeed;
        }
        
        // 根据关卡配置更新背景移动速度（在攻击状态检查之后，确保新速度能立即生效）
        this.updateScrollSpeed(elapsedSeconds, currentTime);
        
        // 根据城市朝向更新背景偏移（背景移动方向与城市朝向相反）
        switch (this.city.direction) {
            case 'up': // 城市向上，背景向下移动
                this.bgOffsetY += (this.bgScrollSpeed * deltaTime) / 1000;
                break;
            case 'down': // 城市向下，背景向上移动
                this.bgOffsetY -= (this.bgScrollSpeed * deltaTime) / 1000;
                break;
            case 'left': // 城市向左，背景向右移动
                this.bgOffsetX += (this.bgScrollSpeed * deltaTime) / 1000;
                break;
            case 'right': // 城市向右，背景向左移动
                this.bgOffsetX -= (this.bgScrollSpeed * deltaTime) / 1000;
                break;
        }
        
        // 无限循环：每 20000 像素重置一次
        if (this.bgOffsetX >= this.bgLoopDistance) {
            this.bgOffsetX = 0;
        } else if (this.bgOffsetX <= -this.bgLoopDistance) {
            this.bgOffsetX = 0;
        }
        if (this.bgOffsetY >= this.bgLoopDistance) {
            console.log('背景滚动重置');
            this.bgOffsetY = 0;
        } else if (this.bgOffsetY <= -this.bgLoopDistance) {
            this.bgOffsetY = 0;
        }
    }
    
    // 根据关卡配置更新城市朝向
    updateCityDirection(elapsedSeconds) {
        if (!this.levelConfig || !this.levelConfig.directionChanges) return;
        
        // 遍历所有朝向变化配置
        for (const change of this.levelConfig.directionChanges) {
            // 如果到达指定时间且未处理过
            if (elapsedSeconds >= change.time && !this.directionChangesProcessed.includes(change.time)) {
                this.city.setDirection(change.direction);
                this.directionChangesProcessed.push(change.time);
            }
        }
    }
    
    // 根据关卡配置更新背景移动速度
    updateScrollSpeed(elapsedSeconds, currentTime) {
        if (!this.levelConfig || !this.levelConfig.speedChanges) return;
        
        // 遍历所有速度变化配置
        for (const change of this.levelConfig.speedChanges) {
            // 如果到达指定时间且未处理过
            if (elapsedSeconds >= change.time && !this.speedChangesProcessed.includes(change.time)) {
                this.normalScrollSpeed = change.speed;
                // 立即应用新速度（因为已经在攻击状态检查之后调用）
                this.bgScrollSpeed = this.normalScrollSpeed;
                this.speedChangesProcessed.push(change.time);
            }
        }
    }
    
    // 根据关卡配置更新怪物生成速率
    updateMonsterSpawnRate(elapsedSeconds) {
        if (!this.levelConfig || !this.levelConfig.monsterRateChanges) return;
        
        // 遍历所有怪物生成速率变化配置
        for (const change of this.levelConfig.monsterRateChanges) {
            // 如果到达指定时间且未处理过
            if (elapsedSeconds >= change.time && !this.monsterRateChangesProcessed.includes(change.time)) {
                const currentRate = this.monsterSpawner ? this.monsterSpawner.spawnRateMultiplier : 1.0;
                console.log(`到达 ${change.time} 秒，更新怪物生成速率：${currentRate} -> ${change.rate}x`);
                if (this.monsterSpawner) {
                    this.monsterSpawner.spawnRateMultiplier = change.rate;
                }
                this.monsterRateChangesProcessed.push(change.time);
            }
        }
    }
    
    // 生成怪物
    update(deltaTime, currentTime) {
        // 计算已流逝的时间（秒）
        const elapsedSeconds = (this.totalGameTime - this.gameTime) / 1000;
        
        // 检查是否处于特殊战斗状态（精英怪或 Boss 存活）
        const isInSpecialBattle = (this.bossSpawned && !this.bossKilled) || 
                                  (this.elite1Spawned && !this.elite1Killed) || 
                                  (this.elite2Spawned && !this.elite2Killed);
        
        // 如果不是特殊战斗，更新游戏时间和背景移动
        if (!isInSpecialBattle) {
            this.gameTime -= deltaTime;
            
            // 检查 Boss 战胜利条件
            if (this.bossSpawned && this.bossKilled) {
                this.gameOver(true);
                return;
            }
            
            // 检查时间胜利条件（仅在未生成 Boss 时）
            if (!this.bossSpawned && this.gameTime <= 0) {
                this.gameOver(true);
                return;
            }
            
            // 检查是否生成 Boss（4 分 30 秒 = 270 秒）
            if (!this.bossSpawned && elapsedSeconds >= 270) {
                this.spawnBoss();
            }
            
            // 检查是否生成精英怪 1（1 分 30 秒 = 90 秒）
            if (!this.elite1Spawned && elapsedSeconds >= 90) {
                this.spawnElite1();
            }
            
            // 检查是否生成精英怪 2（3 分钟 = 180 秒）
            if (!this.elite2Spawned && elapsedSeconds >= 180) {
                this.spawnElite2();
            }
            
            // 根据关卡配置改变城市朝向
            this.updateCityDirection(elapsedSeconds);
            
            // 根据关卡配置更新怪物生成速率
            this.updateMonsterSpawnRate(elapsedSeconds);
            
            // 暂时取消：检查是否处于被攻击状态（2 秒内未受到攻击则恢复）
            // const isUnderAttack = (currentTime - this.lastAttackTime <= 2000);
            // 
            // if (!isUnderAttack) {
            //     this.bgScrollSpeed = this.normalScrollSpeed;
            // } else {
            //     this.bgScrollSpeed = this.attackScrollSpeed;
            // }
            
            // 根据关卡配置更新背景移动速度
            this.updateScrollSpeed(elapsedSeconds, currentTime);
            
            // 根据城市朝向更新背景偏移
            switch (this.city.direction) {
                case 'up': // 城市向上，背景向下移动
                    this.bgOffsetY += (this.bgScrollSpeed * deltaTime) / 1000;
                    break;
                case 'down': // 城市向下，背景向上移动
                    this.bgOffsetY -= (this.bgScrollSpeed * deltaTime) / 1000;
                    break;
                case 'left': // 城市向左，背景向右移动
                    this.bgOffsetX += (this.bgScrollSpeed * deltaTime) / 1000;
                    break;
                case 'right': // 城市向右，背景向左移动
                    this.bgOffsetX -= (this.bgScrollSpeed * deltaTime) / 1000;
                    break;
            }
            
            // 无限循环：每 20000 像素重置一次
            if (Math.abs(this.bgOffsetY) > 20000) this.bgOffsetY = 0;
            if (Math.abs(this.bgOffsetX) > 20000) this.bgOffsetX = 0;
        }
        
        // 更新城市旋转
        if (this.city) {
            this.city.updateRotation(currentTime);
        }
        
        // 更新怪物生成器
        if (this.monsterSpawner) {
            this.monsterSpawner.update(currentTime, this.totalGameTime - this.gameTime);
        }
        
        // 更新怪物（应用背景偏移）
        this.monsters.forEach(monster => monster.update(deltaTime));
        
        // 更新英雄（不应用背景偏移）
        this.heroes.forEach(hero => hero.update(deltaTime, currentTime));
        
        // 清理死亡怪物和英雄
        this.monsters = this.monsters.filter(m => !m.isDead);
        this.heroes = this.heroes.filter(h => !h.isDead);
        
        // 城市自动攻击
        const attacks = this.city.autoAttack(currentTime);
        attacks.forEach(attack => this.executeAttack(attack));
        
        // 更新抛射物
        this.updateProjectiles(deltaTime);
        
        // 更新范围效果
        this.updateAreaEffects(currentTime);
                
        // 尝试发放暂存奖励
        this.tryDeliverPendingRewards();
                
        // 更新 UI
        this.updateUI();
    }
    
    // 更新范围效果
    updateAreaEffects(currentTime) {
        if (!this.areaEffects) this.areaEffects = [];
        
        this.areaEffects = this.areaEffects.filter(effect => {
            const elapsed = currentTime - effect.startTime;
            if (elapsed >= effect.duration) {
                return false;
            }
            
            // 更新透明度
            effect.alpha = 0.8 * (1 - elapsed / effect.duration);
            return true;
        });
    }
    
    // 渲染游戏
    render() {
        const ctx = this.ctx;
        
        // 清空画布
        ctx.fillStyle = '#0f3460';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制背景网格
        this.drawGrid();
        
        // 绘制城市（不应用背景偏移）
        this.city.draw(ctx);
        
        // 绘制英雄（不应用背景偏移）
        this.heroes.forEach(hero => hero.draw(ctx));
        
        // 绘制怪物（不应用背景偏移）
        this.monsters.forEach(monster => monster.draw(ctx));
        
        // 绘制范围效果
        this.drawAreaEffects(ctx);
        
        // 绘制抛射物
        this.projectiles.forEach(proj => this.drawProjectile(proj));
        
        // 绘制宝箱
        this.drawChests(ctx);
        
        // 绘制攻击范围（调试用，城市）
        if (this.debug) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(this.city.x, this.city.y, 300, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    
    // 绘制背景网格
    drawGrid() {
        const ctx = this.ctx;
        ctx.strokeStyle = 'rgba(210, 180, 70, 0.5)'; // 土黄色（khaki/darkkhaki）
        ctx.lineWidth = 3; // 增大线条宽度
        
        const gridSize = 50;
        
        // 垂直线（随 bgOffsetX 移动）
        const totalCols = Math.ceil((this.canvas.width + this.bgLoopDistance * 2) / gridSize);
        for (let i = 0; i < totalCols; i++) {
            const x = (i * gridSize) - this.bgLoopDistance + (this.bgOffsetX % this.bgLoopDistance);
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.canvas.height);
            ctx.stroke();
        }
        
        // 水平线（随 bgOffsetY 移动，绘制足够的行数覆盖 20000 像素）
        const totalRows = Math.ceil((this.canvas.height + this.bgLoopDistance * 2) / gridSize);
        for (let i = 0; i < totalRows; i++) {
            const y = (i * gridSize) - this.bgLoopDistance + (this.bgOffsetY % this.bgLoopDistance);
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.canvas.width, y);
            ctx.stroke();
        }
    }
    
    // 绘制范围效果
    drawAreaEffects(ctx) {
        if (!this.areaEffects) return;
        
        this.areaEffects.forEach(effect => {
            // 防止非法数据
            if (!effect || typeof effect.x !== 'number' || typeof effect.y !== 'number') return;
            if (typeof effect.range !== 'number' || effect.range <= 0) return;
            if (typeof effect.alpha !== 'number' || effect.alpha < 0) return;
            
            ctx.save();
            
            // 根据建筑类型选择颜色
            let baseColor;
            switch (effect.buildingType) {
                case ElementType.ARCHER:
                case 'archer': // 兼容英雄类型
                    baseColor = [255, 107, 107];
                    break;
                case ElementType.MAGIC:
                case 'magic':
                    baseColor = [78, 205, 196];
                    break;
                case ElementType.KNIGHT:
                case 'knight':
                    baseColor = [255, 215, 0];
                    break;
                case ElementType.WALL:
                case 'wall':
                    baseColor = [155, 155, 155];
                    break;
                default:
                    baseColor = [255, 255, 255];
            }
            
            const alpha = Math.max(0, Math.min(1, effect.alpha));
            const strokeColor = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${alpha})`;
            const fillColor = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${alpha * 0.3})`;
            
            // 确保范围为正数
            const range = Math.max(1, effect.range);
            
            try {
                // 绘制范围圆
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(effect.x, effect.y, range, 0, Math.PI * 2);
                ctx.stroke();
                
                // 绘制填充
                ctx.fillStyle = fillColor;
                ctx.fill();
                
                // 绘制冲击波（确保半径为正数）
                const waveProgress = Math.max(0, Math.min(1, 1 - alpha / 0.8));
                const waveRadius = Math.max(1, range * waveProgress * 1.5);
                
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(effect.x, effect.y, waveRadius, 0, Math.PI * 2);
                ctx.stroke();
            } catch (e) {
                console.error('绘制范围效果失败:', e, effect);
            }
            
            ctx.restore();
        });
    }
    
    // 执行攻击
    executeAttack(attack) {
        if (!attack || !attack.target) return;
        
        // 创建抛射物（使用实际坐标）
        this.createProjectile(this.city.x, this.city.y, attack.target, attack.damage, attack.type);
    }
    
    // 创建抛射物
    createProjectile(x, y, target, damage, type) {
        this.projectiles.push({
            x, y,
            target,
            damage,
            type,
            speed: 5,
            color: type === 'magic' ? '#4ecdc4' : '#ff6b6b'
        });
    }
    
    // 更新抛射物
    updateProjectiles(deltaTime) {
        this.projectiles = this.projectiles.filter(proj => {
            if (proj.target.isDead) return false;
            
            const dx = proj.target.x - proj.x;
            const dy = proj.target.y - proj.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < proj.speed) {
                // 击中目标
                proj.target.takeDamage(proj.damage);
                return false;
            }
            
            // 移动抛射物
            proj.x += (dx / dist) * proj.speed;
            proj.y += (dy / dist) * proj.speed;
            
            return true;
        });
    }
    
    // 绘制抛射物
    drawProjectile(proj) {
        const ctx = this.ctx;
        
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 5, 0, Math.PI * 2);
        ctx.fill();
        
        // 光晕
        const gradient = ctx.createRadialGradient(proj.x, proj.y, 0, proj.x, proj.y, 10);
        gradient.addColorStop(0, proj.color);
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 10, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // 绘制宝箱
    drawChests(ctx) {
        if (!this.chests || this.chests.length === 0) return;
        
        this.chests.forEach(chest => {
            // 绘制宝箱光晕
            const gradient = ctx.createRadialGradient(
                chest.x, chest.y, 0,
                chest.x, chest.y, chest.radius * 1.5
            );
            gradient.addColorStop(0, 'rgba(255, 215, 0, 0.4)');
            gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(chest.x, chest.y, chest.radius * 1.5, 0, Math.PI * 2);
            ctx.fill();
            
            // 绘制宝箱本体
            ctx.fillStyle = chest.isOpen ? 'rgba(255, 215, 0, 0.3)' : chest.color;
            ctx.beginPath();
            ctx.arc(chest.x, chest.y, chest.radius, 0, Math.PI * 2);
            ctx.fill();
            
            // 绘制宝箱边框
            ctx.strokeStyle = '#ffd700';
            ctx.lineWidth = 3;
            ctx.stroke();
            
            // 绘制宝箱图标
            ctx.font = 'bold 24px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fff';
            ctx.fillText(chest.icon, chest.x, chest.y);
            
            // 如果宝箱已开启，显示开启动画
            if (chest.isOpen) {
                const pulseSize = chest.radius + Math.sin(Date.now() / 100) * 5;
                ctx.strokeStyle = `rgba(255, 215, 0, ${0.5 + Math.sin(Date.now() / 100) * 0.3})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(chest.x, chest.y, pulseSize, 0, Math.PI * 2);
                ctx.stroke();
            }
        });
    }
    
    // 怪物被击杀
    onMonsterKilled(monster) {
        this.killCount++;
        this.currentKillProgress++;
        
        // 新增：根据怪物类型给予奖励
        if (monster.isElite) {
            // 精英怪：10 经验 + 10 金币
            this.exp += 10;
            this.gold += 10;
            console.log(`获得：+10⭐ 经验，+10💰 金币`);
        } else {
            // 普通怪：1 经验 + 1 金币
            this.exp += 1;
            this.gold += 1;
            console.log(`获得：+1⭐ 经验，+1💰 金币`);
        }
        
        // 更新 UI 显示
        this.updateResourceUI();
        
        // 检查是否生成新元素（向下取整）
        const requiredKills = Math.floor(this.killsForElement);
        if (this.currentKillProgress >= requiredKills) {
            this.elementGrid.addRandomElement();
            this.currentKillProgress = 0;
            
            // 逐步增加获取元素的成本
            this.killsForElement = Math.min(
                this.maxKillsForElement,
                this.killsForElement + this.elementCostIncreaseRate
            );
        }
    }
    
    // 元素合成
    onElementMerged(element) {
        // 检查是否4星元素
        if (element.star === 4) {
            // 30%概率直接触发技能选择，70%概率召唤英雄
            if (Math.random() < 0.3) {
                console.log('4星元素：触发技能选择！');
                
                // 触发范围攻击
                const attack = this.city.useElement(element);
                if (attack && attack.type === 'area') {
                    this.executeAreaAttack(attack);
                }
                
                // 显示技能选择
                this.showSkillSelection();
            } else {
                console.log('4星元素：召唤英雄！');
                
                // 也触发范围攻击
                const attack = this.city.useElement(element);
                if (attack && attack.type === 'area') {
                    this.executeAreaAttack(attack);
                }
                
                // 召唤英雄
                this.summonHero(element.type);
            }
        } else {
            // 非4星元素：正常攻击
            const attack = this.city.useElement(element);
            if (attack) {
                if (attack.type === 'area') {
                    this.executeAreaAttack(attack);
                } else {
                    this.executeAttack(attack);
                }
            }
        }
        
        // 记录合成动作，检查是否增加格子
        this.elementActionCount++;
        this.checkAddNewCell();
    }
    
    // 元素使用
    onElementUsed(element) {
        // 检查是否4星元素
        if (element.star === 4) {
            // 30%概率直接触发技能选择，70%概率召唤英雄
            if (Math.random() < 0.3) {
                console.log('4星元素：触发技能选择！');
                
                // 触发范围攻击
                const attack = this.city.useElement(element);
                if (attack && attack.type === 'area') {
                    this.executeAreaAttack(attack);
                }
                
                // 显示技能选择
                this.showSkillSelection();
            } else {
                console.log('4星元素：召唤英雄！');
                
                // 也触发范围攻击
                const attack = this.city.useElement(element);
                if (attack && attack.type === 'area') {
                    this.executeAreaAttack(attack);
                }
                
                // 召唤英雄
                this.summonHero(element.type);
            }
        } else {
            // 非4星元素：正常攻击
            const attack = this.city.useElement(element);
            if (attack) {
                if (attack.type === 'area') {
                    this.executeAreaAttack(attack);
                } else {
                    this.executeAttack(attack);
                }
            }
        }
        
        // 记录消除动作，检查是否增加格子
        this.elementActionCount++;
        this.checkAddNewCell();
    }
    
    // 显示技能选择
    showSkillSelection() {
        this.skillSystem.show();
    }
    
    // 执行范围政击
    executeAreaAttack(attack) {
        const targets = [];
        const attackRange = attack.range;
        
        // 查找范围内的所有怪物
        for (const monster of this.monsters) {
            const dist = Utils.distance(this.city.x, this.city.y, monster.x, monster.y);
            if (dist <= attackRange) {
                targets.push(monster);
            }
        }
        
        // 创建范围攻击特效
        this.createAreaEffect(this.city.x, this.city.y, attackRange, attack.buildingType);
        
        // 对所有目标造成伤害
        targets.forEach(target => {
            // 延迟伤害，配合特效
            setTimeout(() => {
                if (!target.isDead) {
                    target.takeDamage(attack.damage);
                }
            }, 200);
        });
        
        // 显示命中数量
        if (targets.length > 0) {
            Utils.createParticle(
                this.city.x,
                this.city.y - 50,
                `命中 ${targets.length} 个目标!`,
                '#ffd700'
            );
        }
    }
    
    // 创建范围效果
    createAreaEffect(x, y, range, buildingType, isHeroSkill = false) {
        const effect = {
            x, y,
            range,
            buildingType,
            isHeroSkill, // 英雄技能特效
            alpha: 0.8,
            startTime: performance.now(),
            duration: isHeroSkill ? 800 : 500 // 英雄技能效果更长
        };
        
        this.areaEffects = this.areaEffects || [];
        this.areaEffects.push(effect);
    }
    
    // 创建特效
    createSpecialEffect(x, y, icon, color) {
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8;
            const distance = 30;
            const px = x + Math.cos(angle) * distance;
            const py = y + Math.sin(angle) * distance;
            
            setTimeout(() => {
                Utils.createParticle(px, py, icon, color);
            }, i * 50);
        }
    }
    
    // 检查是否增加新格子
    checkAddNewCell() {
        if (this.elementActionCount >= this.actionsForNewCell) {
            this.elementGrid.addCell();
            this.elementActionCount = 0;
        }
    }
    
    // 召唤英雄
    summonHero(elementType) {
        // 在城市附近生成英雄（使用实际坐标）
        const angle = Math.random() * Math.PI * 2;
        const distance = 80 + Math.random() * 40;
        const x = this.city.x + Math.cos(angle) * distance;
        const y = this.city.y + Math.sin(angle) * distance;
        
        // 根据元素类型创建英雄
        const hero = new Hero(this, elementType, x, y);
        this.heroes.push(hero);
        
        // 显示召唤特效
        this.createSpecialEffect(x, y, '✨', hero.color);
        
        Utils.createParticle(
            x,
            y - 40,
            `召唤 ${hero.name}！`,
            hero.color
        );
        
        console.log(`召唤了一个 ${hero.name}！`);
    }
    
    // 根据关卡配置更新城市朝向
    updateCityDirection(elapsedSeconds) {
        if (!this.levelConfig || !this.levelConfig.directionChanges) return;
        
        // 遍历所有朝向变化配置
        for (const change of this.levelConfig.directionChanges) {
            // 如果到达指定时间且未处理过
            if (elapsedSeconds >= change.time && !this.directionChangesProcessed.includes(change.time)) {
                console.log(`到达 ${change.time} 秒，改变朝向：${this.city.direction} -> ${change.direction}`);
                this.city.setDirection(change.direction);
                this.directionChangesProcessed.push(change.time);
            }
        }
    }
    
    // 根据关卡配置更新背景移动速度
    updateScrollSpeed(elapsedSeconds) {
        if (!this.levelConfig || !this.levelConfig.speedChanges) return;
        
        // 遍历所有速度变化配置
        for (const change of this.levelConfig.speedChanges) {
            // 如果到达指定时间且未处理过
            if (elapsedSeconds >= change.time && !this.speedChangesProcessed.includes(change.time)) {
                console.log(`到达 ${change.time} 秒，更新背景速度：${this.normalScrollSpeed} -> ${change.speed}px/s`);
                this.normalScrollSpeed = change.speed;
                // 如果当前不是被攻击状态，立即应用新速度
                const currentTime = performance.now();
                if (currentTime - this.lastAttackTime > 2000) {
                    this.bgScrollSpeed = this.normalScrollSpeed;
                }
                this.speedChangesProcessed.push(change.time);
            }
        }
    }
    
    // 根据关卡配置更新怪物生成速率
    updateMonsterSpawnRate(elapsedSeconds) {
        if (!this.levelConfig || !this.levelConfig.monsterRateChanges) return;
        
        // 遍历所有怪物生成速率变化配置
        for (const change of this.levelConfig.monsterRateChanges) {
            // 如果到达指定时间且未处理过
            if (elapsedSeconds >= change.time && !this.monsterRateChangesProcessed.includes(change.time)) {
                console.log(`到达 ${change.time} 秒，更新怪物生成速率：${this.monsterSpawner.spawnRateMultiplier} -> ${change.rate}x`);
                if (this.monsterSpawner) {
                    this.monsterSpawner.spawnRateMultiplier = change.rate;
                }
                this.monsterRateChangesProcessed.push(change.time);
            }
        }
    }
    
    // 生成 Boss
    spawnBoss() {
        this.bossSpawned = true;
        console.log('⚠️ BOSS 战开始！');
        
        // 从上方中间边缘外刷出
        const x = this.canvas.width / 2;
        const y = -50; // 边缘外 50 像素
        
        // 创建 Boss 怪物（近战类型）
        const boss = new Monster(this, x, y, 'melee');
        
        // 设置 Boss 属性
        boss.maxHp = 1000;
        boss.hp = 1000;
        boss.speed = 0.4;
        boss.damage = 50;
        boss.attackCooldown = 1500;
        boss.radius = 40; // Boss 体型更大
        boss.color = '#8b0000'; // 深红色
        boss.isBoss = true; // Boss 标记
        
        this.monsters.push(boss);
        
        // 显示 Boss 登场特效
        this.createSpecialEffect(x, y, '👹', '#ff0000');
        Utils.createParticle(
            x,
            y + 50,
            '⚠️ BOSS 降临！',
            '#ff0000'
        );
        
        // 暂停普通怪物生成
        this.monsterSpawner.stopSpawning();
    }
    
    // Boss 被击杀
    onBossKilled() {
        this.bossKilled = true;
        console.log('🎉 BOSS 被击杀！');
        
        // 显示胜利预告
        Utils.createParticle(
            this.city.x,
            this.city.y - 100,
            '🎉 BOSS 已击败！胜利！',
            '#ffd700'
        );
        
        // 恢复普通怪物生成（虽然 Boss 战后应该胜利了，但为了完整性）
        if (this.monsterSpawner) {
            this.monsterSpawner.isSpawning = true;
        }
    }
    
    // 生成精英怪 1
    spawnElite1() {
        this.elite1Spawned = true;
        console.log('⚠️ 精英怪 1 出现！');
        
        // 从上方中间边缘外刷出
        const x = this.canvas.width / 2;
        const y = -50; // 边缘外 50 像素
        
        // 创建精英怪 1（近战类型）
        const elite1 = new Monster(this, x, y, 'melee');
        
        // 设置精英怪 1 属性
        elite1.maxHp = 400;
        elite1.hp = 400;
        elite1.speed = 0.5;
        elite1.damage = 30;
        elite1.attackCooldown = 1500;
        elite1.radius = 25; // 精英怪体型较大
        elite1.color = '#ff8c00'; // 深橙色
        elite1.isElite = true; // 精英标记
        elite1.eliteName = '精英怪 1'; // 精英名称
        
        this.monsters.push(elite1);
        
        // 显示精英怪登场特效
        this.createSpecialEffect(x, y, '💪', '#ff8c00');
        Utils.createParticle(
            x,
            y + 50,
            '⚠️ 精英怪 1 降临！',
            '#ff8c00'
        );
        
        // 生成宝箱
        this.spawnChest();
        
        // 暂停普通怪物生成
        this.monsterSpawner.stopSpawning();
    }
    
    // 精英怪被击杀
    onEliteKilled(eliteName) {
        if (eliteName === '精英怪 1') {
            this.elite1Killed = true;
        } else if (eliteName === '精英怪 2') {
            this.elite2Killed = true;
        }
        console.log(`🎉 ${eliteName} 被击杀！`);
        
        // 显示击杀预告
        Utils.createParticle(
            this.city.x,
            this.city.y - 80,
            `🎉 ${eliteName} 已击败！`,
            '#ffd700'
        );
        
        // 开启宝箱
        this.openChest();
        
        // 恢复普通怪物生成
        if (this.monsterSpawner) {
            this.monsterSpawner.isSpawning = true;
        }
    }
    
    // 生成宝箱
    spawnChest() {
        // 随机位置（排除边缘）
        const margin = 100; // 距离边缘的最小距离
        const x = margin + Math.random() * (this.canvas.width - 2 * margin);
        const y = margin + Math.random() * (this.canvas.height - 2 * margin);
        
        const chest = {
            x: x,
            y: y,
            radius: 20,
            isOpen: false,
            icon: '🎁',
            color: '#ffd700'
        };
        
        this.chests.push(chest);
        
        console.log('🎁 宝箱生成在:', x, y);
    }
    
    // 开启宝箱
    openChest() {
        if (this.chests.length === 0) {
            console.log('没有可开启的宝箱');
            return;
        }
        
        // 找到第一个未开启的宝箱
        const chest = this.chests.find(c => !c.isOpen);
        if (!chest) {
            console.log('所有宝箱都已开启');
            return;
        }
        
        chest.isOpen = true;
        console.log('🎁 宝箱开启！');
        
        // 显示开启特效
        this.createSpecialEffect(chest.x, chest.y, '✨', '#ffd700');
        Utils.createParticle(
            chest.x,
            chest.y - 30,
            '🎁 宝箱开启！',
            '#ffd700'
        );
        
        // 生成奖励（3 星元素）
        setTimeout(() => {
            this.grantRandom3StarElement();
        }, 500);
        
        // 延迟移除宝箱
        setTimeout(() => {
            this.chests = this.chests.filter(c => c !== chest);
        }, 1000);
    }
    
    // 授予随机 3 星元素
    grantRandom3StarElement() {
        const types = [ElementType.WALL, ElementType.ARCHER, ElementType.MAGIC, ElementType.KNIGHT];
        const randomType = types[Math.floor(Math.random() * types.length)];
        const rewardElement = new Element(randomType, 3); // 3 星元素
        
        console.log('获得 3 星元素:', rewardElement.getIcon(), rewardElement.type);
        
        // 检查是否有空位
        const emptyCell = this.elementGrid.getEmptyCell();
        if (emptyCell) {
            // 有空位，直接放入
            emptyCell.setElement(rewardElement);
            console.log('格子有空位，直接放入');
            
            Utils.createParticle(
                this.city.x,
                this.city.y - 120,
                `获得 ${rewardElement.getIcon()} 3 星 ${rewardElement.type.toUpperCase()}!`,
                '#4ecdc4'
            );
        } else {
            // 无空位，暂存
            this.pendingRewards.push(rewardElement);
            console.log('格子已满，暂存奖励，当前暂存:', this.pendingRewards.length);
            
            Utils.createParticle(
                this.city.x,
                this.city.y - 120,
                `格子已满！${rewardElement.getIcon()} 3 星暂存`,
                '#ff6b6b'
            );
            
            // 显示暂存提示
            this.showPendingRewardNotice();
        }
    }
    
    // 显示暂存奖励提示
    showPendingRewardNotice() {
        if (this.pendingRewards.length === 0) return;
        
        const count = this.pendingRewards.length;
        Utils.createParticle(
            this.city.x,
            this.city.y - 150,
            `📦 待领取：${count}个 3 星元素`,
            '#ffa500'
        );
    }
    
    // 尝试发放暂存奖励
    tryDeliverPendingRewards() {
        if (this.pendingRewards.length === 0) return;
        
        let delivered = false;
        
        // 依次尝试放入暂存的奖励
        while (this.pendingRewards.length > 0) {
            const element = this.pendingRewards[0];
            const emptyCell = this.elementGrid.getEmptyCell();
            
            if (emptyCell) {
                emptyCell.setElement(element);
                this.pendingRewards.shift();
                delivered = true;
                
                console.log('📦 暂存的元素已放入:', element.getIcon());
                Utils.createParticle(
                    this.city.x,
                    this.city.y - 100,
                    `📦 领取 ${element.getIcon()} 3 星!`,
                    '#4ecdc4'
                );
            } else {
                break; // 没有空位了
            }
        }
        
        if (delivered) {
            this.showPendingRewardNotice();
        }
    }
    
    // 生成精英怪 2
    spawnElite2() {
        this.elite2Spawned = true;
        console.log('⚠️ 精英怪 2 出现！');
        
        // 从上方中间边缘外刷出
        const x = this.canvas.width / 2;
        const y = -50; // 边缘外 50 像素
        
        // 创建精英怪 2（远程类型）
        const elite2 = new Monster(this, x, y, 'ranged');
        
        // 设置精英怪 2 属性
        elite2.maxHp = 500;
        elite2.hp = 500;
        elite2.speed = 0.6;
        elite2.damage = 30;
        elite2.attackCooldown = 2000;
        elite2.range = 120; // 射程 120px
        elite2.radius = 25; // 精英怪体型较大
        elite2.color = '#9932cc'; // 深紫色
        elite2.isElite = true; // 精英标记
        elite2.eliteName = '精英怪 2'; // 精英名称
        
        this.monsters.push(elite2);
        
        // 显示精英怪登场特效
        this.createSpecialEffect(x, y, '🏹', '#9932cc');
        Utils.createParticle(
            x,
            y + 50,
            '⚠️ 精英怪 2 降临！',
            '#9932cc'
        );
        
        // 生成宝箱
        this.spawnChest();
        
        // 暂停普通怪物生成
        this.monsterSpawner.stopSpawning();
    }
    
    // 更新 UI
    updateUI() {
        // 更新时间
        const seconds = Math.max(0, Math.ceil(this.gameTime / 1000));
        document.getElementById('timer').textContent = seconds;
            
        // 更新击杀数（显示进度，向下取整）
        const requiredKills = Math.floor(this.killsForElement);
        const progress = `${this.currentKillProgress}/${requiredKills}`;
        document.getElementById('kill-count').textContent = `${this.killCount} (${progress})`;
        
        // 新增：更新资源显示
        this.updateResourceUI();
            
        // Boss 战提示
        if (this.bossSpawned && !this.bossKilled) {
            document.getElementById('timer').style.color = '#ff4444';
            document.getElementById('timer').style.fontWeight = 'bold';
        } else {
            document.getElementById('timer').style.color = 'white';
            document.getElementById('timer').style.fontWeight = 'normal';
        }
    }
    
    // 新增：更新资源 UI 显示
    updateResourceUI() {
        document.getElementById('gold-count').textContent = this.gold;
        document.getElementById('exp-count').textContent = this.exp;
    }
    
    // 游戏结束
    gameOver(victory) {
        this.isRunning = false;
            
        const modal = document.getElementById('game-over-modal');
        const result = document.getElementById('game-result');
        const stats = document.getElementById('game-stats');
            
        if (victory) {
            if (this.bossSpawned && this.bossKilled) {
                result.textContent = '🎉 击败 BOSS！胜利！';
            } else {
                result.textContent = '🎉 胜利！';
            }
            result.style.color = '#4ecdc4';
        } else {
            if (this.bossSpawned) {
                result.textContent = '💀 被 BOSS 击败';
            } else {
                result.textContent = '💀 失败';
            }
            result.style.color = '#ff6b6b';
        }
            
        let statsText = `击杀怪物：${this.killCount}`;
        if (this.bossSpawned) {
            statsText += ` | BOSS 战：${this.bossKilled ? '胜利' : '失败'}`;
        }
        stats.textContent = statsText;
            
        modal.classList.remove('hidden');
    }
    
    // 重新开始
    restart() {
        // 重置状态
        this.isRunning = false;
        this.paused = false;
        this.gameTime = this.totalGameTime;
        this.killCount = 0;
        this.killsForElement = 1; // 重置为初始值
        this.currentKillProgress = 0;
        this.elementActionCount = 0; // 重置元素动作计数
        this.bossSpawned = false; // 重置 Boss 状态
        this.bossKilled = false;
        this.elite1Spawned = false; // 重置精英怪状态
        this.elite1Killed = false;
        this.elite2Spawned = false;
        this.elite2Killed = false;
        this.chests = []; // 重置宝箱
        this.pendingRewards = []; // 重置暂存奖励
        this.monsters = [];
        this.heroes = []; // 清空英雄
        this.projectiles = [];
        this.areaEffects = []; // 重置范围效果
        
        // 隐藏弹窗
        document.getElementById('game-over-modal').classList.add('hidden');
        
        // 重新初始化
        this.init();
        
        // 开始游戏
        this.start();
    }
    
    // 暂停游戏
    togglePause() {
        if (!this.isRunning) return;
        
        this.paused = !this.paused;
        
        const pauseModal = document.getElementById('pause-modal');
        const pauseBtn = document.getElementById('pause-btn');
        
        if (this.paused) {
            pauseModal.classList.remove('hidden');
            pauseBtn.textContent = '▶️ 继续';
            console.log('游戏已暂停');
        } else {
            pauseModal.classList.add('hidden');
            pauseBtn.textContent = '⏸️ 暂停';
            console.log('游戏已继续');
        }
    }
}
