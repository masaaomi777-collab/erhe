// 城市类
class City {
    constructor(game, x, y) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.radius = 60;
        
        // 城市朝向
        this.direction = 'up'; // 初始朝向上
        this.targetDirection = null; // 目标朝向（用于旋转动画）
        this.rotationAngle = 0; // 当前旋转角度（弧度）
        this.isRotating = false; // 是否正在旋转
        this.rotationStartTime = 0; // 旋转开始时间
        this.rotationDuration = 1000; // 旋转持续时间（毫秒）
        this.startAngle = 0; // 起始角度
        this.targetAngle = 0; // 目标角度
        
        // 创建建筑
        this.wall = new Wall(this);
        this.archer = new ArcherTower(this);
        this.magic = new MagicTower(this);
        this.knight = new KnightOrder(this);
        
        this.buildings = {
            [ElementType.WALL]: this.wall,
            [ElementType.ARCHER]: this.archer,
            [ElementType.MAGIC]: this.magic,
            [ElementType.KNIGHT]: this.knight
        };
        
        // 初始化 UI
        this.updateAllUI();
    }
    
    // 更新所有建筑UI
    updateAllUI() {
        this.wall.updateUI();
        this.archer.updateUI();
        this.magic.updateUI();
        this.knight.updateUI();
    }
    
    // 自动攻击/回复
    autoAttack(currentTime) {
        const attacks = [];
        
        // 城墙自动回复
        this.wall.execute(currentTime);
        
        // 弓箭塔自动攻击
        const archerAttack = this.archer.execute(currentTime);
        if (archerAttack) attacks.push(archerAttack);
        
        // 魔法塔自动攻击
        const magicAttack = this.magic.execute(currentTime);
        if (magicAttack) attacks.push(magicAttack);
        
        // 骑士团自动攻击
        const knightAttack = this.knight.execute(currentTime);
        if (knightAttack) attacks.push(knightAttack);
        
        return attacks;
    }
    
    // 使用元素触发攻击（合成或主动释放）
    useElement(element) {
        const building = this.buildings[element.type];
        if (!building) return null;
        
        const power = element.getPower() * 3; // 增强攻击值为3倍
        
        if (element.type === ElementType.WALL) {
            // 城墙直接回复（强化效果）
            building.heal(power);
            
            // 显示强化效果
            this.game.createSpecialEffect(this.x, this.y, '✨', '#4ecdc4');
            return null;
        } else {
            // 其他建筑进行范围攻击
            return {
                type: 'area',
                buildingType: element.type,
                damage: power,
                attackType: building.attackType,
                range: building.range * 1.5 // 范围扩大1.5個
            };
        }
    }
    
    // 受到伤害
    takeDamage(damage) {
        // 记录受击时间，触发背景减速
        this.game.lastAttackTime = performance.now();
        console.log('城市受到攻击！背景减速至 10 像素/秒');
        return this.wall.takeDamage(damage);
    }
    
    // 是否被摧毁
    isDestroyed() {
        return this.wall.currentHp <= 0;
    }
    
    // 升级建筑
    upgradeBuilding(type) {
        const building = this.buildings[type];
        if (building) {
            building.upgrade();
        }
    }
    
    // 绘制城市
    draw(ctx) {
        ctx.save();
        
        // 应用旋转（以城市中心为原点）
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotationAngle);
        ctx.translate(-this.x, -this.y);
        
        // 城市光环
        
        // 城市光环
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius + 20);
        gradient.addColorStop(0, 'rgba(255, 215, 0, 0.3)');
        gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 20, 0, Math.PI * 2);
        ctx.fill();
        
        // 城市主体
        ctx.fillStyle = '#5a5a5a';
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // 绘制城堡图标
        ctx.font = '48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffd700';
        ctx.fillText('🏰', this.x, this.y);
        
        // 绘制攻击范围（调试用）
        if (this.game.debug) {
            ctx.strokeStyle = 'rgba(255, 0, 0, 0.2)';
            ctx.lineWidth = 1;
            
            // 弓箭塔范围
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.archer.range, 0, Math.PI * 2);
            ctx.stroke();
            
            // 魔法塔范围
            ctx.strokeStyle = 'rgba(0, 255, 0, 0.2)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.magic.range, 0, Math.PI * 2);
            ctx.stroke();
            
            // 骑士团范围
            ctx.strokeStyle = 'rgba(255, 255, 0, 0.2)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.knight.range, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        ctx.restore();
    }
    
    // 设置城市朝向
    setDirection(direction) {
        if (this.direction === direction) return; // 目标方向相同，不旋转
        
        // 如果正在旋转，更新目标方向
        if (this.isRotating) {
            this.targetDirection = direction;
            console.log('旋转中，目标方向设置为:', direction);
            return;
        }
        
        // 开始旋转动画
        this.startRotation(direction);
    }
    
    // 开始旋转
    startRotation(targetDirection) {
        const directionMap = {
            'up': 0,
            'right': Math.PI / 2,
            'down': Math.PI,
            'left': -Math.PI / 2
        };
        
        this.targetDirection = targetDirection;
        this.startAngle = this.rotationAngle;
        this.targetAngle = directionMap[targetDirection];
        
        // 计算最短旋转路径
        let angleDiff = this.targetAngle - this.startAngle;
        
        // 确保旋转角度在 -π 到 π 之间（最短路径）
        while (angleDiff > Math.PI) {
            angleDiff -= Math.PI * 2;
        }
        while (angleDiff < -Math.PI) {
            angleDiff += Math.PI * 2;
        }
        
        this.targetAngle = this.startAngle + angleDiff;
        this.isRotating = true;
        this.rotationStartTime = performance.now();
        
        console.log('开始旋转:', this.direction, '->', targetDirection);
        console.log('起始角度:', this.startAngle, '目标角度:', this.targetAngle, '角度差:', angleDiff);
    }
    
    // 更新旋转
    updateRotation(currentTime) {
        if (!this.isRotating) return;
        
        const elapsed = currentTime - this.rotationStartTime;
        const progress = Math.min(elapsed / this.rotationDuration, 1); // 0-1 的进度
        
        // 使用缓动函数（easeInOutSine）使旋转更平滑
        const easeProgress = -(Math.cos(progress * Math.PI) - 1) / 2;
        
        // 插值计算当前角度
        this.rotationAngle = this.startAngle + (this.targetAngle - this.startAngle) * easeProgress;
        
        console.log('旋转进度:', progress, '当前角度:', this.rotationAngle);
        
        // 旋转完成
        if (progress >= 1) {
            this.isRotating = false;
            this.rotationAngle = this.targetAngle;
            this.direction = this.targetDirection;
            this.game.cityDirection = this.targetDirection; // 同步到游戏
            
            console.log('旋转完成！最终方向:', this.direction);
            
            // 检查是否有下一个目标方向（连续转向）
            if (this.targetDirection && this.targetDirection !== this.direction) {
                this.startRotation(this.targetDirection);
            }
        }
    }
}
