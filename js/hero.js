// 英雄类型
const HeroType = {
    WALL: 'wall',      // 守护者（城墙）
    ARCHER: 'archer',  // 神射手（弓箭塔）
    MAGIC: 'magic',    // 法师（魔法塔）
    KNIGHT: 'knight'   // 圣骑士（骑士团）
};

// 英雄基类
class Hero {
    constructor(game, type, x, y) {
        this.game = game;
        this.type = type;
        this.x = x;
        this.y = y;
        
        // 基础属性
        this.radius = 20;
        this.maxHp = 200;
        this.hp = this.maxHp;
        this.damage = 30;
        this.attackRange = 150;
        this.moveSpeed = 1.5;
        this.attackCooldown = 1500;
        this.lastAttackTime = 0;
        
        // 技能相关
        this.skillCooldown = 5000; // 技能冷却5秒
        this.lastSkillTime = 0;
        this.skillChance = 0.3; // 30%概率释放技能
        
        // 移动相关
        this.targetX = x;
        this.targetY = y;
        this.moveTimer = 0;
        this.moveInterval = 3000; // 3秒移动一次
        
        // 状态
        this.isDead = false;
        this.angle = 0;
        
        // 根据类型设置属性
        this.initializeByType();
    }
    
    // 根据类型初始化
    initializeByType() {
        switch (this.type) {
            case HeroType.WALL:
                // 守护者：高血量，低攻击，短距离
                this.maxHp = 400;
                this.hp = this.maxHp;
                this.damage = 20;
                this.attackRange = 100;
                this.color = '#9b9b9b';
                this.icon = '🛡️';
                this.name = '守护者';
                break;
            case HeroType.ARCHER:
                // 神射手：中血量，中攻击，远距离
                this.maxHp = 150;
                this.hp = this.maxHp;
                this.damage = 40;
                this.attackRange = 200;
                this.color = '#ff6b6b';
                this.icon = '🏹';
                this.name = '神射手';
                break;
            case HeroType.MAGIC:
                // 法师：低血量，高攻击，远距离
                this.maxHp = 100;
                this.hp = this.maxHp;
                this.damage = 50;
                this.attackRange = 180;
                this.color = '#4ecdc4';
                this.icon = '🔮';
                this.name = '法师';
                break;
            case HeroType.KNIGHT:
                // 圣骑士：高血量，高攻击，中距离
                this.maxHp = 250;
                this.hp = this.maxHp;
                this.damage = 45;
                this.attackRange = 120;
                this.color = '#ffd93d';
                this.icon = '⚔️';
                this.name = '圣骑士';
                break;
        }
    }
    
    // 更新
    update(deltaTime, currentTime) {
        if (this.isDead) return;
        
        // 更新移动
        this.updateMovement(deltaTime, currentTime);
        
        // 尝试攻击
        this.tryAttack(currentTime);
        
        // 尝试释放技能
        this.trySkill(currentTime);
    }
    
    // 更新移动
    updateMovement(deltaTime, currentTime) {
        this.moveTimer += deltaTime;
        
        // 每隔一段时间选择新的移动目标
        if (this.moveTimer >= this.moveInterval) {
            this.selectNewMoveTarget();
            this.moveTimer = 0;
        }
        
        // 移动到目标位置
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > 5) {
            this.angle = Math.atan2(dy, dx);
            this.x += (dx / dist) * this.moveSpeed;
            this.y += (dy / dist) * this.moveSpeed;
        }
    }
    
    // 选择新的移动目标（围绕城市巡逻）
    selectNewMoveTarget() {
        const city = this.game.city;
        const angle = Math.random() * Math.PI * 2;
        const distance = 100 + Math.random() * 100; // 距离城市 100-200 像素
        
        this.targetX = city.x + Math.cos(angle) * distance;
        this.targetY = city.y + Math.sin(angle) * distance;
        
        // 限制在画布范围内
        this.targetX = Utils.clamp(this.targetX, 50, this.game.canvas.width - 50);
        this.targetY = Utils.clamp(this.targetY, 50, this.game.canvas.height - 50);
    }
    
    // 尝试攻击
    tryAttack(currentTime) {
        if (currentTime - this.lastAttackTime < this.attackCooldown) return;
        
        const target = this.findNearestEnemy();
        if (!target) return;
        
        const dist = Utils.distance(this.x, this.y, target.x, target.y);
        if (dist <= this.attackRange) {
            this.attack(target);
            this.lastAttackTime = currentTime;
        }
    }
    
    // 查找最近的敌人
    findNearestEnemy() {
        const monsters = this.game.monsters;
        let nearest = null;
        let minDist = this.attackRange;
        
        for (const monster of monsters) {
            const dist = Utils.distance(this.x, this.y, monster.x, monster.y);
            if (dist < minDist) {
                minDist = dist;
                nearest = monster;
            }
        }
        
        return nearest;
    }
    
    // 攻击
    attack(target) {
        this.game.createProjectile(this.x, this.y, target, this.damage, 'hero');
    }
    
    // 尝试释放技能
    trySkill(currentTime) {
        if (currentTime - this.lastSkillTime < this.skillCooldown) return;
        
        // 检查周围是否有敌人
        const nearbyEnemies = this.getNearbyEnemies();
        if (nearbyEnemies.length === 0) return;
        
        // 概率释放技能
        if (Math.random() < this.skillChance) {
            this.useSkill(nearbyEnemies);
            this.lastSkillTime = currentTime;
        }
    }
    
    // 获取周围的敌人
    getNearbyEnemies() {
        const enemies = [];
        const skillRange = this.attackRange * 1.5;
        
        for (const monster of this.game.monsters) {
            const dist = Utils.distance(this.x, this.y, monster.x, monster.y);
            if (dist <= skillRange) {
                enemies.push(monster);
            }
        }
        
        return enemies;
    }
    
    // 使用技能（对周围一圈敌人造成伤害）
    useSkill(enemies) {
        const skillDamage = this.damage * 2; // 技能伤害为普通攻击的2倍
        const skillRange = this.attackRange * 1.5;
        
        console.log(`${this.name} 释放技能，攻击 ${enemies.length} 个目标！`);
        
        // 创建技能特效
        this.game.createAreaEffect(this.x, this.y, skillRange, this.type, true);
        
        // 对所有敌人造成伤害
        enemies.forEach(enemy => {
            setTimeout(() => {
                if (!enemy.isDead) {
                    enemy.takeDamage(skillDamage);
                }
            }, 200);
        });
        
        // 显示技能提示
        Utils.createParticle(
            this.x,
            this.y - 30,
            `${this.icon} 技能！`,
            this.color
        );
    }
    
    // 受到伤害
    takeDamage(damage) {
        this.hp -= damage;
        
        if (this.hp <= 0) {
            this.die();
            return true;
        }
        return false;
    }
    
    // 死亡
    die() {
        this.isDead = true;
        console.log(`${this.name} 已阵亡`);
        
        Utils.createParticle(
            this.x,
            this.y,
            '💀',
            '#ff4757'
        );
    }
    
    // 绘制
    draw(ctx) {
        if (this.isDead) return;
        
        ctx.save();
        
        // 绘制攻击范围（调试用）
        if (this.game.debug) {
            ctx.strokeStyle = `${this.color}40`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.attackRange, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // 绘制光环
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius + 10);
        gradient.addColorStop(0, `${this.color}60`);
        gradient.addColorStop(1, `${this.color}00`);
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 10, 0, Math.PI * 2);
        ctx.fill();
        
        // 绘制身体
        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // 绘制图标
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.fillText(this.icon, this.x, this.y);
        
        ctx.restore();
        
        // 绘制血条
        const hpPercent = this.hp / this.maxHp;
        const barWidth = this.radius * 2;
        const barHeight = 4;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - 12, barWidth, barHeight);
        
        ctx.fillStyle = hpPercent > 0.3 ? '#4ecdc4' : '#ff6b6b';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - 12, barWidth * hpPercent, barHeight);
        
        // 绘制名字
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeText(this.name, this.x, this.y + this.radius + 12);
        ctx.fillText(this.name, this.x, this.y + this.radius + 12);
    }
}
