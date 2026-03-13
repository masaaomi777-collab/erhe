// 关卡配置数据
// 修改说明：直接在这里配置城市朝向变化的时间点
const LevelConfig = {
    // 当前关卡配置
    currentLevel: {
        name: "自定义关卡",
        duration: 300, // 关卡时长（秒）
        directionChanges: [
            { time: 0, direction: 'up' },      // 初始朝上
            { time: 40, direction: 'right' }, 
            { time: 110, direction: 'down' },
            { time: 115, direction: 'right' },
            { time: 120, direction: 'up' },
            { time: 200, direction: 'left' },
            { time: 215, direction: 'down' },
            { time: 220, direction: 'left' },
            { time: 230, direction: 'up' },
            { time: 240, direction: 'right' }
            // 添加更多朝向变化示例：
            // { time: 80, direction: 'down' },   // 80 秒后朝下
            // { time: 120, direction: 'left' },  // 120 秒后朝左
            // { time: 160, direction: 'up' }     // 160 秒后朝上
        ],
        // 背景移动速度配置（像素/秒）- 可随时间点变化
        speedChanges: [
            { time: 0, speed: 50 },
            { time: 40, speed: 50 },
            { time: 110, speed: 80 },
            { time: 115, speed: 100 },
            { time: 120, speed: 50 },
            { time: 200, speed: 70 },
            { time: 215, speed: 80 },
            { time: 220, speed: 100 },
            { time: 230, speed: 80 },
            { time: 240, speed: 50 }      // 初始速度 50px/s
            // 可以继续添加更多速度变化
            // { time: 60, speed: 60 },   // 60 秒后速度变为 60px/s
            // { time: 120, speed: 70 }   // 120 秒后速度变为 70px/s
        ],
        // 怪物生成速率配置 - 可随时间点变化
        monsterRateChanges: [
            { time: 0, rate: 1.0 },
            { time: 40, rate: 1.0 },
            { time: 110, rate: 0.5 },
            { time: 115, rate: 0.5 },
            { time: 120, rate: 1.0 },
            { time: 200, rate: 0.6 },
            { time: 215, rate: 0.5 },
            { time: 220, rate: 0.5 },
            { time: 230, rate: 0.6 },
            { time: 240, rate: 1.0 }  // 初始生成速率 1.0x
            // 可以继续添加更多速率变化
            // { time: 60, rate: 1.2 },   // 60 秒后速率变为 1.2x
            // { time: 120, rate: 1.5 }   // 120 秒后速率变为 1.5x
        ]
    },
    
    // 获取当前关卡配置
    getLevel() {
        return this.currentLevel;
    }
};
