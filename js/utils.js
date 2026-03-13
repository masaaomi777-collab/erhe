// 工具函数
const Utils = {
    // 计算两点距离
    distance(x1, y1, x2, y2) {
        return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
    },
    
    // 随机整数
    randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },
    
    // 随机浮点数
    randomFloat(min, max) {
        return Math.random() * (max - min) + min;
    },
    
    // 从数组中随机选择
    randomChoice(array) {
        return array[Math.floor(Math.random() * array.length)];
    },
    
    // 角度转弧度
    degToRad(deg) {
        return deg * Math.PI / 180;
    },
    
    // 计算角度
    getAngle(x1, y1, x2, y2) {
        return Math.atan2(y2 - y1, x2 - x1);
    },
    
    // 限制数值范围
    clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    },
    
    // 线性插值
    lerp(start, end, t) {
        return start + (end - start) * t;
    },
    
    // 创建粒子效果
    createParticle(x, y, text, color = '#ffd700') {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.textContent = text;
        particle.style.left = x + 'px';
        particle.style.top = y + 'px';
        particle.style.color = color;
        document.getElementById('game-container').appendChild(particle);
        
        setTimeout(() => particle.remove(), 1000);
    },
    
    // 格式化时间
    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
};
