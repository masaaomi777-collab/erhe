// 元素类型
const ElementType = {
    WALL: 'wall',      // 城墙
    ARCHER: 'archer',  // 弓箭塔
    MAGIC: 'magic',    // 魔法塔
    KNIGHT: 'knight'   // 骑士团
};

// 元素图标
const ElementIcon = {
    [ElementType.WALL]: '🛡️',
    [ElementType.ARCHER]: '🏹',
    [ElementType.MAGIC]: '🔮',
    [ElementType.KNIGHT]: '⚔️'
};

// 元素类
class Element {
    constructor(type, star = 1) {
        this.type = type;
        this.star = Math.min(4, Math.max(1, star)); // 星级 1-4
        this.id = Date.now() + Math.random();
    }
    
    // 获取元素强度值
    getPower() {
        return Math.pow(2, this.star - 1) * 10; // 1星=10, 2星=20, 3星=40, 4星=80
    }
    
    // 获取图标
    getIcon() {
        return ElementIcon[this.type];
    }
    
    // 获取星级显示
    getStarDisplay() {
        return '⭐'.repeat(this.star);
    }
    
    // 能否与另一元素合成
    canMergeWith(other) {
        return other && 
               this.type === other.type && 
               this.star === other.star && 
               this.star < 4;
    }
    
    // 合成
    merge(other) {
        if (this.canMergeWith(other)) {
            return new Element(this.type, this.star + 1);
        }
        return null;
    }
    
    // 克隆
    clone() {
        return new Element(this.type, this.star);
    }
}
