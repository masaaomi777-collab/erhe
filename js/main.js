// 游戏入口
let game;

// 页面加载完成后初始化游戏
window.addEventListener('DOMContentLoaded', () => {
    console.log('移动要塞 - 塔防合成游戏');
    console.log('游戏规则：');
    console.log('1. 保护城市存活 5 分钟即可胜利');
    console.log('2. 拖动相同星级的相同元素进行合成');
    console.log('3. 将元素拖到战场可立即触发攻击');
    console.log('4. 合成或使用 4 星元素可选择强化技能');
    
    // 创建游戏实例
    game = new Game();
    
    // 绑定重新开始按钮
    const restartBtn = document.getElementById('restart-btn');
    restartBtn.addEventListener('click', () => {
        game.restart();
    });
    
    // 绑定暂停按钮
    const pauseBtn = document.getElementById('pause-btn');
    pauseBtn.addEventListener('click', () => {
        game.togglePause();
    });
    
    // 绑定继续按钮
    const resumeBtn = document.getElementById('resume-btn');
    resumeBtn.addEventListener('click', () => {
        game.togglePause();
    });
    
    // 开始游戏
    game.start();
    
    console.log('游戏已启动！');
    
    // 添加键盘快捷键支持（P 键暂停）
    document.addEventListener('keydown', (e) => {
        if (e.key === 'p' || e.key === 'P') {
            game.togglePause();
        }
    });
    
    // 调试模式（可选）
    window.toggleDebug = () => {
        game.debug = !game.debug;
        console.log('调试模式:', game.debug);
    };
    
    // 作弊模式（开发用）
    window.cheat = {
        addElement: () => {
            game.elementGrid.addRandomElement();
            console.log('添加了一个随机元素');
        },
        clearMonsters: () => {
            game.monsters.forEach(m => m.die());
            game.monsters = [];
            console.log('清空了所有怪物');
        },
        addTime: (seconds = 30) => {
            game.gameTime += seconds * 1000;
            console.log(`添加了 ${seconds} 秒时间`);
        },
        heal: () => {
            game.city.wall.currentHp = game.city.wall.maxHp;
            game.city.wall.updateUI();
            console.log('城墙生命值已恢复');
        },
        showSkill: () => {
            game.showSkillSelection();
            console.log('显示技能选择');
        }
    };
    
    console.log('提示：可在控制台使用以下命令：');
    console.log('- toggleDebug() - 切换调试模式');
    console.log('- cheat.addElement() - 添加随机元素');
    console.log('- cheat.clearMonsters() - 清空怪物');
    console.log('- cheat.addTime(30) - 添加时间');
    console.log('- cheat.heal() - 恢复生命');
    console.log('- cheat.showSkill() - 显示技能选择');
});

// 防止页面滚动
document.addEventListener('touchmove', (e) => {
    if (e.target.closest('#game-container')) {
        e.preventDefault();
    }
}, { passive: false });

// 防止双击缩放
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
        e.preventDefault();
    }
    lastTouchEnd = now;
}, false);
