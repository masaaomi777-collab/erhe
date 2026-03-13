// 建筑类型
const BuildingType = {
    WALL: 'wall',
    ARCHER: 'archer',
    MAGIC: 'magic',
    KNIGHT: 'knight'
};

// 建筑基类
class Building {
    constructor(type, city) {
        this.type = type;
        this.city = city;
        this.level = 1;
        this.lastAttackTime = 0;
    }
    
    // 获取冷却时间（毫秒）
    getCooldown() {
        return 1000 - (this.level - 1) * 80; // 基础1秒，每级减少0.08秒
    }
    
    // 能否攻击
    canAttack(currentTime) {
        return currentTime - this.lastAttackTime >= this.getCooldown();
    }
    
    // 升级
    upgrade() {
        this.level++;
        this.updateUI();
    }
    
    // 更新UI
    updateUI() {
        // 子类实现
    }
    
    // 执行攻击/回复
    execute(currentTime, elementPower = 0) {
        // 子类实现
    }
}

// 城墙 - 生存能力
class Wall extends Building {
    constructor(city) {
        super(BuildingType.WALL, city);
        this.maxHp = 1000;
        this.currentHp = this.maxHp;
        this.regenRate = 5; // 每次回复5点
    }
    
    // 受到伤害
    takeDamage(damage) {
        this.currentHp = Math.max(0, this.currentHp - damage);
        this.updateUI();
        return this.currentHp <= 0;
    }
    
    // 回复生命
    heal(amount) {
        const oldHp = this.currentHp;
        this.currentHp = Math.min(this.maxHp, this.currentHp + amount);
        this.updateUI();
        
        if (this.currentHp > oldHp) {
            Utils.createParticle(
                this.city.x,
                this.city.y - 30,
                `+${Math.floor(this.currentHp - oldHp)}`,
                '#4ecdc4'
            );
        }
    }
    
    execute(currentTime, elementPower = 0) {
        if (!this.canAttack(currentTime)) return false;
        
        const healAmount = this.regenRate * this.level + elementPower;
        this.heal(healAmount);
        this.lastAttackTime = currentTime;
        return true;
    }
    
    updateUI() {
        const hpPercent = (this.currentHp / this.maxHp) * 100;
        document.getElementById('wall-hp').style.width = hpPercent + '%';
        document.getElementById('wall-level').textContent = this.level;
    }
    
    upgrade() {
        super.upgrade();
        this.maxHp += 200;
        this.currentHp = Math.min(this.currentHp + 200, this.maxHp);
        this.regenRate += 2;
    }
}

// 弓箭塔 - 远程物理攻击
class ArcherTower extends Building {
    constructor(city) {
        super(BuildingType.ARCHER, city);
        this.damage = 10;
        this.range = 250; // 基础 200 + 50
        this.attackType = 'physical';
    }
    
    execute(currentTime, elementPower = 0) {
        if (!this.canAttack(currentTime)) return null;
        
        const target = this.findTarget();
        if (!target) return null;
        
        const totalDamage = this.damage * this.level + elementPower;
        this.lastAttackTime = currentTime;
        
        return { target, damage: totalDamage, type: this.attackType };
    }
    
    findTarget() {
        // 查找范围内的敌人
        const monsters = this.city.game.monsters;
        let closestMonster = null;
        let closestDist = this.range;
        
        for (const monster of monsters) {
            const dist = Utils.distance(this.city.x, this.city.y, monster.x, monster.y);
            if (dist < closestDist) {
                closestDist = dist;
                closestMonster = monster;
            }
        }
        
        return closestMonster;
    }
    
    updateUI() {
        document.getElementById('archer-level').textContent = this.level;
        document.getElementById('archer-damage').textContent = this.damage * this.level;
    }
    
    upgrade() {
        super.upgrade();
        this.damage += 5;
        this.range += 10;
    }
}

// 魔法塔 - 远程魔法攻击
class MagicTower extends Building {
    constructor(city) {
        super(BuildingType.MAGIC, city);
        this.damage = 15;
        this.range = 230; // 基础 180 + 50
        this.attackType = 'magic';
    }
    
    execute(currentTime, elementPower = 0) {
        if (!this.canAttack(currentTime)) return null;
        
        const target = this.findTarget();
        if (!target) return null;
        
        const totalDamage = this.damage * this.level + elementPower;
        this.lastAttackTime = currentTime;
        
        return { target, damage: totalDamage, type: this.attackType };
    }
    
    findTarget() {
        // 优先攻击远程怪物
        const monsters = this.city.game.monsters;
        let target = null;
        let closestDist = this.range;
        
        // 先找远程怪物
        for (const monster of monsters) {
            if (!monster.isRanged) continue;
            const dist = Utils.distance(this.city.x, this.city.y, monster.x, monster.y);
            if (dist < closestDist) {
                closestDist = dist;
                target = monster;
            }
        }
        
        // 没有远程怪物就攻击最近的
        if (!target) {
            for (const monster of monsters) {
                const dist = Utils.distance(this.city.x, this.city.y, monster.x, monster.y);
                if (dist < closestDist) {
                    closestDist = dist;
                    target = monster;
                }
            }
        }
        
        return target;
    }
    
    updateUI() {
        document.getElementById('magic-level').textContent = this.level;
        document.getElementById('magic-damage').textContent = this.damage * this.level;
    }
    
    upgrade() {
        super.upgrade();
        this.damage += 7;
        this.range += 15;
    }
}

// 骑士团 - 近战物理攻击
class KnightOrder extends Building {
    constructor(city) {
        super(BuildingType.KNIGHT, city);
        this.damage = 20;
        this.range = 150; // 基础 100 + 50
        this.attackType = 'physical';
    }
    
    execute(currentTime, elementPower = 0) {
        if (!this.canAttack(currentTime)) return null;
        
        const target = this.findTarget();
        if (!target) return null;
        
        const totalDamage = this.damage * this.level + elementPower;
        this.lastAttackTime = currentTime;
        
        return { target, damage: totalDamage, type: this.attackType };
    }
    
    findTarget() {
        // 攻击最近的敌人
        const monsters = this.city.game.monsters;
        let closestMonster = null;
        let closestDist = this.range;
        
        for (const monster of monsters) {
            const dist = Utils.distance(this.city.x, this.city.y, monster.x, monster.y);
            if (dist < closestDist) {
                closestDist = dist;
                closestMonster = monster;
            }
        }
        
        return closestMonster;
    }
    
    updateUI() {
        document.getElementById('knight-level').textContent = this.level;
        document.getElementById('knight-damage').textContent = this.damage * this.level;
    }
    
    upgrade() {
        super.upgrade();
        this.damage += 10;
        this.range += 5;
    }
}
