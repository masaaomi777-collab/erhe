// 技能系统
class SkillSystem {
    constructor(game) {
        this.game = game;
        this.modal = document.getElementById('skill-modal');
        this.optionsContainer = document.getElementById('skill-options');
        
        // 可用技能列表
        this.availableSkills = [
            {
                id: 'upgrade_wall',
                name: '🛡️ 强化城墙',
                description: '城墙生命值上限+200，回复速度+2',
                apply: () => {
                    this.game.city.wall.upgrade();
                }
            },
            {
                id: 'upgrade_archer',
                name: '🏹 强化弓箭塔',
                description: '弓箭塔攻击力+5，射程+10',
                apply: () => {
                    this.game.city.archer.upgrade();
                }
            },
            {
                id: 'upgrade_magic',
                name: '🔮 强化魔法塔',
                description: '魔法塔攻击力+7，射程+15',
                apply: () => {
                    this.game.city.magic.upgrade();
                }
            },
            {
                id: 'upgrade_knight',
                name: '⚔️ 强化骑士团',
                description: '骑士团攻击力+10，射程+5',
                apply: () => {
                    this.game.city.knight.upgrade();
                }
            },
            {
                id: 'heal_full',
                name: '💚 完全治疗',
                description: '城墙生命值完全恢复',
                apply: () => {
                    this.game.city.wall.currentHp = this.game.city.wall.maxHp;
                    this.game.city.wall.updateUI();
                }
            },
            {
                id: 'clear_monsters',
                name: '💥 清场',
                description: '消灭所有怪物',
                apply: () => {
                    const count = this.game.monsters.length;
                    this.game.monsters.forEach(m => m.die());
                    this.game.monsters = [];
                    Utils.createParticle(
                        this.game.canvas.width / 2,
                        this.game.canvas.height / 2,
                        `消灭 ${count} 只怪物！`,
                        '#ffd700'
                    );
                }
            },
            {
                id: 'speed_boost',
                name: '⚡ 攻速提升',
                description: '所有建筑攻击冷却减少20%',
                apply: () => {
                    const buildings = [
                        this.game.city.wall,
                        this.game.city.archer,
                        this.game.city.magic,
                        this.game.city.knight
                    ];
                    
                    buildings.forEach(building => {
                        const originalCooldown = building.getCooldown.bind(building);
                        building.getCooldown = function() {
                            return originalCooldown() * 0.8;
                        };
                    });
                }
            },
            {
                id: 'damage_boost',
                name: '🔥 伤害提升',
                description: '所有建筑伤害永久+50%',
                apply: () => {
                    this.game.city.archer.damage = Math.floor(this.game.city.archer.damage * 1.5);
                    this.game.city.magic.damage = Math.floor(this.game.city.magic.damage * 1.5);
                    this.game.city.knight.damage = Math.floor(this.game.city.knight.damage * 1.5);
                    this.game.city.updateAllUI();
                }
            },
            {
                id: 'range_boost',
                name: '🎯 射程提升',
                description: '所有建筑攻击范围+30%',
                apply: () => {
                    this.game.city.archer.range = Math.floor(this.game.city.archer.range * 1.3);
                    this.game.city.magic.range = Math.floor(this.game.city.magic.range * 1.3);
                    this.game.city.knight.range = Math.floor(this.game.city.knight.range * 1.3);
                }
            },
            {
                id: 'time_bonus',
                name: '⏰ 时间延长',
                description: '游戏时间延长30秒',
                apply: () => {
                    this.game.gameTime += 30000;
                }
            }
        ];
    }
    
    // 显示技能选择
    show() {
        // 随机选择3个技能
        const shuffled = [...this.availableSkills].sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, 3);
        
        // 清空选项
        this.optionsContainer.innerHTML = '';
        
        // 创建选项
        selected.forEach(skill => {
            const option = document.createElement('div');
            option.className = 'skill-option';
            option.innerHTML = `
                <div class="skill-name">${skill.name}</div>
                <div class="skill-desc">${skill.description}</div>
            `;
            
            option.addEventListener('click', () => {
                this.selectSkill(skill);
            });
            
            this.optionsContainer.appendChild(option);
        });
        
        // 显示弹窗
        this.modal.classList.remove('hidden');
        
        // 暂停游戏
        this.game.paused = true;
    }
    
    // 选择技能
    selectSkill(skill) {
        // 应用技能效果
        skill.apply();
        
        // 显示提示
        Utils.createParticle(
            this.game.canvas.width / 2,
            this.game.canvas.height / 2,
            skill.name,
            '#ffd700'
        );
        
        // 隐藏弹窗
        this.hide();
    }
    
    // 隐藏弹窗
    hide() {
        this.modal.classList.add('hidden');
        this.game.paused = false;
    }
}
