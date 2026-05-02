/**
 * Ninja Dojo - Action Platformer
 * Controles: ← → (andar), ↑ (pular), X (ataque), Z (shuriken)
 * Inimigos ninjas, chefão final, sistema de projéteis
 */

// ==================== CONFIGURAÇÕES DO CANVAS ====================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const CANVAS_WIDTH = 1000;
const CANVAS_HEIGHT = 500;
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

// ==================== CONSTANTES DO JOGO ====================
const GRAVITY = 0.8;
const GROUND_Y = CANVAS_HEIGHT - 60;

// ==================== ESTADO DO JOGO ====================
let gameRunning = true;
let gameWin = false;
let frame = 0;
let cameraX = 0;
let levelWidth = 3000; // Largura da fase
let bossDefeated = false;

// ==================== CLASSE DO JOGADOR ====================
class Player {
    constructor() {
        this.x = 100;
        this.y = GROUND_Y - 50;
        this.width = 35;
        this.height = 50;
        this.vx = 0;
        this.vy = 0;
        this.isJumping = false;
        this.facingRight = true;
        this.health = 100;
        this.maxHealth = 100;
        this.shurikens = 5;
        this.isAttacking = false;
        this.attackTimer = 0;
        this.invincibleTimer = 0;
        this.attackDamage = 20;
        this.shurikenDamage = 15;
        this.state = 'idle'; // idle, running, jumping, attacking
    }
    
    update() {
        // Aplicar movimento horizontal
        this.vx *= 0.98; // Atrito
        this.x += this.vx;
        
        // Aplicar gravidade
        this.vy += GRAVITY;
        this.y += this.vy;
        
        // Limites
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > levelWidth) this.x = levelWidth - this.width;
        
        // Chão
        if (this.y + this.height >= GROUND_Y) {
            this.y = GROUND_Y - this.height;
            this.vy = 0;
            this.isJumping = false;
        }
        
        // Atualizar timers
        if (this.attackTimer > 0) {
            this.attackTimer--;
            this.isAttacking = this.attackTimer > 0;
        }
        
        if (this.invincibleTimer > 0) {
            this.invincibleTimer--;
        }
        
        // Atualizar estado de animação
        if (this.isAttacking) {
            this.state = 'attacking';
        } else if (this.isJumping || this.vy !== 0) {
            this.state = 'jumping';
        } else if (Math.abs(this.vx) > 0.5) {
            this.state = 'running';
        } else {
            this.state = 'idle';
        }
        
        // Atualizar direção
        if (this.vx !== 0) this.facingRight = this.vx > 0;
    }
    
    move(direction) {
        if (!gameRunning || gameWin) return;
        this.vx += direction * 0.8;
        if (this.vx > 6) this.vx = 6;
        if (this.vx < -6) this.vx = -6;
    }
    
    jump() {
        if (!gameRunning || gameWin) return;
        if (!this.isJumping) {
            this.vy = -12;
            this.isJumping = true;
        }
    }
    
    attack() {
        if (!gameRunning || gameWin) return;
        if (this.attackTimer === 0) {
            this.isAttacking = true;
            this.attackTimer = 10;
            playAttackSound();
        }
    }
    
    throwShuriken() {
        if (!gameRunning || gameWin) return;
        if (this.shurikens > 0) {
            this.shurikens--;
            updateUI();
            const direction = this.facingRight ? 1 : -1;
            shurikens.push(new Shuriken(
                this.x + this.width/2, 
                this.y + this.height/2,
                direction
            ));
            playShurikenSound();
        }
    }
    
    takeDamage(amount) {
        if (this.invincibleTimer > 0) return;
        this.health -= amount;
        this.invincibleTimer = 30;
        updateUI();
        
        if (this.health <= 0) {
            this.health = 0;
            gameOver();
        }
    }
    
    getAttackBox() {
        const attackRange = 45;
        const attackX = this.facingRight ? this.x + this.width : this.x - attackRange;
        return {
            x: attackX,
            y: this.y,
            w: attackRange,
            h: this.height
        };
    }
    
    draw() {
        ctx.save();
        
        // Efeito de invencibilidade (piscar)
        if (this.invincibleTimer > 0 && Math.floor(Date.now() / 50) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }
        
        // Posição na tela (com câmera)
        const drawX = this.x - cameraX;
        
        // Corpo do ninja
        ctx.fillStyle = '#1a1a2e';
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.roundRect(drawX, this.y, this.width, this.height, 8);
        ctx.fill();
        
        // Cabeça
        ctx.fillStyle = '#2c2c3e';
        ctx.beginPath();
        ctx.arc(drawX + this.width/2, this.y - 8, this.width/2.5, 0, Math.PI * 2);
        ctx.fill();
        
        // Faixa na cabeça
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(drawX + 5, this.y - 12, this.width - 10, 6);
        
        // Olhos
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(drawX + this.width*0.35, this.y - 10, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(drawX + this.width*0.65, this.y - 10, 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#1a1a2e';
        ctx.beginPath();
        ctx.arc(drawX + this.width*0.35, this.y - 10, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(drawX + this.width*0.65, this.y - 10, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Espada (quando atacando)
        if (this.isAttacking) {
            ctx.fillStyle = '#c0c0c0';
            const swordX = this.facingRight ? drawX + this.width : drawX - 20;
            ctx.fillRect(swordX, this.y + 15, 35, 6);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(swordX + 30, this.y + 12, 8, 12);
        }
        
        // Braços (animação de corrida)
        if (this.state === 'running') {
            const armOffset = Math.sin(Date.now() * 0.015) * 10;
            ctx.fillStyle = '#2c2c3e';
            ctx.fillRect(drawX - 8, this.y + 20 + armOffset, 8, 15);
            ctx.fillRect(drawX + this.width, this.y + 20 - armOffset, 8, 15);
        }
        
        ctx.restore();
    }
}

// ==================== CLASSE DO INIMIGO ====================
class Enemy {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 35;
        this.height = 48;
        this.vx = 0.8;
        this.health = 40;
        this.maxHealth = 40;
        this.attackTimer = 0;
        this.attackCooldown = 60;
        this.attackDamage = 10;
        this.active = true;
        this.facingRight = true;
        this.moveDirection = 1;
        this.moveRange = 150;
        this.startX = x;
    }
    
    update(player) {
        if (!this.active) return;
        
        // Movimento padrão (patrulha)
        this.x += this.vx * this.moveDirection;
        
        // Limitar movimento
        if (this.x - this.startX > this.moveRange) {
            this.moveDirection = -1;
            this.facingRight = false;
        }
        if (this.x - this.startX < -this.moveRange) {
            this.moveDirection = 1;
            this.facingRight = true;
        }
        
        // Detectar proximidade do jogador para atacar
        const distToPlayer = Math.abs(this.x - player.x);
        if (distToPlayer < 60 && this.attackTimer === 0) {
            this.attackTimer = this.attackCooldown;
            // Atacar se estiver próximo
            if (distToPlayer < 50) {
                player.takeDamage(this.attackDamage);
            }
        }
        
        if (this.attackTimer > 0) this.attackTimer--;
    }
    
    takeDamage(amount) {
        this.health -= amount;
        if (this.health <= 0) {
            this.active = false;
        }
    }
    
    draw() {
        if (!this.active) return;
        
        const drawX = this.x - cameraX;
        
        // Corpo do inimigo
        ctx.fillStyle = '#8b4513';
        ctx.beginPath();
        ctx.roundRect(drawX, this.y, this.width, this.height, 8);
        ctx.fill();
        
        // Cabeça
        ctx.fillStyle = '#a0522d';
        ctx.beginPath();
        ctx.arc(drawX + this.width/2, this.y - 6, this.width/2.5, 0, Math.PI * 2);
        ctx.fill();
        
        // Olhos (vermelhos para inimigos)
        ctx.fillStyle = '#ff4444';
        ctx.beginPath();
        ctx.arc(drawX + this.width*0.35, this.y - 8, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(drawX + this.width*0.65, this.y - 8, 3, 0, Math.PI * 2);
        ctx.fill();
        
        // Barra de vida
        const healthPercent = this.health / this.maxHealth;
        ctx.fillStyle = '#333';
        ctx.fillRect(drawX, this.y - 12, this.width, 6);
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(drawX, this.y - 12, this.width * healthPercent, 6);
        
        // Katana
        ctx.fillStyle = '#808080';
        ctx.fillRect(drawX + this.width - 5, this.y + 15, 4, 25);
    }
}

// ==================== CLASSE DO CHEFÃO ====================
class Boss {
    constructor() {
        this.x = levelWidth - 300;
        this.y = GROUND_Y - 70;
        this.width = 60;
        this.height = 70;
        this.health = 200;
        this.maxHealth = 200;
        this.active = true;
        this.attackPattern = 0;
        this.attackTimer = 0;
        this.projectiles = [];
        this.attackDamage = 20;
        this.facingRight = false;
    }
    
    update(player) {
        if (!this.active) return;
        
        // Padrões de ataque
        if (this.attackTimer <= 0) {
            this.attackPattern = Math.floor(Math.random() * 3);
            
            switch(this.attackPattern) {
                case 0: // Ataque direto
                    if (Math.abs(this.x - player.x) < 100) {
                        player.takeDamage(this.attackDamage);
                    }
                    break;
                case 1: // Lançar projétil
                    this.projectiles.push(new BossProjectile(this.x + this.width/2, this.y + this.height/2, player.x));
                    break;
                case 2: // Dash rápido
                    this.dashAttack(player);
                    break;
            }
            
            this.attackTimer = 70;
        } else {
            this.attackTimer--;
        }
        
        // Atualizar projéteis
        for (let i = 0; i < this.projectiles.length; i++) {
            this.projectiles[i].update();
            if (this.projectiles[i].checkCollision(player)) {
                player.takeDamage(15);
                this.projectiles.splice(i, 1);
                i--;
            } else if (this.projectiles[i].x < 0 || this.projectiles[i].x > levelWidth) {
                this.projectiles.splice(i, 1);
                i--;
            }
        }
    }
    
    dashAttack(player) {
        // Movimento rápido em direção ao jogador
        const direction = player.x > this.x ? 1 : -1;
        const dashDistance = 100;
        this.x += direction * dashDistance;
        // Limitar posição
        if (this.x < 100) this.x = 100;
        if (this.x + this.width > levelWidth) this.x = levelWidth - this.width;
        
        // Causar dano se colidir
        if (Math.abs(this.x - player.x) < 60) {
            player.takeDamage(this.attackDamage);
        }
    }
    
    takeDamage(amount) {
        this.health -= amount;
        updateUI();
        
        if (this.health <= 0) {
            this.active = false;
            gameWin = true;
            victory();
        }
    }
    
    draw() {
        if (!this.active) return;
        
        const drawX = this.x - cameraX;
        
        // Corpo grande do chefão
        ctx.fillStyle = '#8b0000';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.roundRect(drawX, this.y, this.width, this.height, 10);
        ctx.fill();
        
        // Armadura
        ctx.fillStyle = '#c0c0c0';
        ctx.fillRect(drawX + 5, this.y + 10, this.width - 10, 20);
        
        // Capacete
        ctx.fillStyle = '#5c0000';
        ctx.beginPath();
        ctx.ellipse(drawX + this.width/2, this.y - 10, 25, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Chifres
        ctx.fillStyle = '#c0c0c0';
        ctx.beginPath();
        ctx.moveTo(drawX + 15, this.y - 15);
        ctx.lineTo(drawX + 25, this.y - 30);
        ctx.lineTo(drawX + 20, this.y - 20);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(drawX + this.width - 15, this.y - 15);
        ctx.lineTo(drawX + this.width - 25, this.y - 30);
        ctx.lineTo(drawX + this.width - 20, this.y - 20);
        ctx.fill();
        
        // Olhos vermelhos brilhantes
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(drawX + this.width*0.35, this.y - 8, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(drawX + this.width*0.65, this.y - 8, 5, 0, Math.PI * 2);
        ctx.fill();
        
        // Barra de vida do boss
        const healthPercent = this.health / this.maxHealth;
        ctx.fillStyle = '#333';
        ctx.fillRect(drawX, this.y - 20, this.width, 8);
        ctx.fillStyle = '#e67e22';
        ctx.fillRect(drawX, this.y - 20, this.width * healthPercent, 8);
        
        ctx.shadowBlur = 0;
    }
}

// ==================== PROJÉTEIS ====================
class Shuriken {
    constructor(x, y, direction) {
        this.x = x;
        this.y = y;
        this.width = 15;
        this.height = 15;
        this.vx = direction * 10;
        this.vy = 0;
        this.active = true;
        this.rotation = 0;
    }
    
    update() {
        this.x += this.vx;
        this.rotation += 0.3;
        
        if (this.x < 0 || this.x > levelWidth) {
            this.active = false;
        }
    }
    
    draw() {
        const drawX = this.x - cameraX;
        ctx.save();
        ctx.translate(drawX + this.width/2, this.y + this.height/2);
        ctx.rotate(this.rotation);
        ctx.fillStyle = '#c0c0c0';
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 8);
        ctx.lineTo(-8, 0);
        ctx.fill();
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class BossProjectile {
    constructor(x, y, targetX) {
        this.x = x;
        this.y = y;
        this.width = 12;
        this.height = 12;
        this.vx = (targetX - x) / 30;
        this.vy = 2;
        this.active = true;
    }
    
    update() {
        this.x += this.vx;
        this.y += this.vy;
        
        if (this.x < 0 || this.x > levelWidth || this.y > CANVAS_HEIGHT) {
            this.active = false;
        }
    }
    
    checkCollision(player) {
        if (this.x < player.x + player.width &&
            this.x + this.width > player.x &&
            this.y < player.y + player.height &&
            this.y + this.height > player.y) {
            return true;
        }
        return false;
    }
    
    draw() {
        const drawX = this.x - cameraX;
        ctx.fillStyle = '#ff4444';
        ctx.beginPath();
        ctx.ellipse(drawX, this.y, 6, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.ellipse(drawX, this.y, 3, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ==================== ENTIDADES DO JOGO ====================
let player;
let enemies = [];
let shurikens = [];
let boss = null;
let bossSpawned = false;

// ==================== CENÁRIO ====================
function drawBackground() {
    // Céu do dojo
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(1, '#2c1810');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // Chão de madeira
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);
    
    // Tábuas do chão
    ctx.strokeStyle = '#654321';
    ctx.lineWidth = 2;
    for (let i = 0; i < 20; i++) {
        const x = (cameraX + i * 50) % CANVAS_WIDTH;
        ctx.beginPath();
        ctx.moveTo(x, GROUND_Y);
        ctx.lineTo(x, CANVAS_HEIGHT);
        ctx.stroke();
    }
    
    // Plataformas
    ctx.fillStyle = '#a0522d';
    ctx.fillRect(300 - cameraX, GROUND_Y - 80, 120, 20);
    ctx.fillRect(700 - cameraX, GROUND_Y - 130, 100, 20);
    ctx.fillRect(1200 - cameraX, GROUND_Y - 100, 100, 20);
    ctx.fillRect(1800 - cameraX, GROUND_Y - 80, 120, 20);
    
    // Decorações (lanternas)
    for (let i = 0; i < 5; i++) {
        const x = (cameraX + i * 400) % CANVAS_WIDTH;
        ctx.fillStyle = '#ff6600';
        ctx.beginPath();
        ctx.ellipse(x, GROUND_Y - 30, 10, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffcc00';
        ctx.beginPath();
        ctx.ellipse(x, GROUND_Y - 35, 5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ==================== COLISÕES E DANO ====================
function updateCollisions() {
    // Ataque do jogador contra inimigos
    if (player.isAttacking) {
        const attackBox = player.getAttackBox();
        
        // Contra inimigos comuns
        for (let enemy of enemies) {
            if (enemy.active && 
                attackBox.x < enemy.x + enemy.width &&
                attackBox.x + attackBox.w > enemy.x &&
                attackBox.y < enemy.y + enemy.height &&
                attackBox.y + attackBox.h > enemy.y) {
                enemy.takeDamage(player.attackDamage);
            }
        }
        
        // Contra o boss
        if (boss && boss.active && 
            attackBox.x < boss.x + boss.width &&
            attackBox.x + attackBox.w > boss.x &&
            attackBox.y < boss.y + boss.height &&
            attackBox.y + attackBox.h > boss.y) {
            boss.takeDamage(player.attackDamage);
        }
    }
    
    // Shurikens contra inimigos
    for (let i = 0; i < shurikens.length; i++) {
        const shuriken = shurikens[i];
        let hit = false;
        
        for (let enemy of enemies) {
            if (enemy.active &&
                shuriken.x < enemy.x + enemy.width &&
                shuriken.x + shuriken.width > enemy.x &&
                shuriken.y < enemy.y + enemy.height &&
                shuriken.y + shuriken.height > enemy.y) {
                enemy.takeDamage(player.shurikenDamage);
                hit = true;
                break;
            }
        }
        
        // Contra boss
        if (!hit && boss && boss.active &&
            shuriken.x < boss.x + boss.width &&
            shuriken.x + shuriken.width > boss.x &&
            shuriken.y < boss.y + boss.height &&
            shuriken.y + shuriken.height > boss.y) {
            boss.takeDamage(player.shurikenDamage);
            hit = true;
        }
        
        if (hit) {
            shurikens.splice(i, 1);
            i--;
        }
    }
    
    // Dano por contato com inimigos
    for (let enemy of enemies) {
        if (enemy.active &&
            player.x < enemy.x + enemy.width &&
            player.x + player.width > enemy.x &&
            player.y < enemy.y + enemy.height &&
            player.y + player.height > enemy.y) {
            player.takeDamage(10);
        }
    }
}

// ==================== SISTEMA DE CÂMERA ====================
function updateCamera() {
    // Câmera segue o jogador
    let targetX = player.x + player.width/2 - CANVAS_WIDTH/2;
    targetX = Math.max(0, Math.min(targetX, levelWidth - CANVAS_WIDTH));
    cameraX = targetX;
}

// ==================== INIMIGOS E BOSS ====================
function spawnEnemies() {
    enemies = [];
    // Inimigos posicionados em diferentes pontos da fase
    enemies.push(new Enemy(400, GROUND_Y - 48));
    enemies.push(new Enemy(800, GROUND_Y - 48));
    enemies.push(new Enemy(1300, GROUND_Y - 48));
    enemies.push(new Enemy(1700, GROUND_Y - 48));
    enemies.push(new Enemy(2100, GROUND_Y - 48));
    enemies.push(new Enemy(2500, GROUND_Y - 48));
}

function checkBossSpawn() {
    if (!bossSpawned && player.x + player.width > levelWidth - 400) {
        bossSpawned = true;
        boss = new Boss();
        document.getElementById('bossStats').classList.remove('hidden');
    }
}

// ==================== INTERFACE ====================
function updateUI() {
    const playerHealthPercent = (player.health / player.maxHealth) * 100;
    document.getElementById('playerHealthFill').style.width = `${playerHealthPercent}%`;
    document.getElementById('playerHealthText').innerHTML = `❤️ ${player.health}`;
    document.getElementById('shurikenCount').textContent = player.shurikens;
    
    if (boss && boss.active) {
        const bossHealthPercent = (boss.health / boss.maxHealth) * 100;
        document.getElementById('bossHealthFill').style.width = `${bossHealthPercent}%`;
        document.getElementById('bossHealthText').innerHTML = `❤️ ${boss.health}`;
    }
}

// ==================== SONS (Web Audio API) ====================
let audioContext = null;

function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playAttackSound() {
    if (!audioContext) return;
    try {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.frequency.value = 440;
        gain.gain.value = 0.15;
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.00001, audioContext.currentTime + 0.1);
        osc.stop(audioContext.currentTime + 0.1);
    } catch(e) {}
}

function playShurikenSound() {
    if (!audioContext) return;
    try {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.frequency.value = 880;
        gain.gain.value = 0.1;
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.00001, audioContext.currentTime + 0.1);
        osc.stop(audioContext.currentTime + 0.1);
    } catch(e) {}
}

function playVictorySound() {
    if (!audioContext) return;
    try {
        const notes = [523, 659, 784];
        notes.forEach((freq, i) => {
            setTimeout(() => {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                osc.connect(gain);
                gain.connect(audioContext.destination);
                osc.frequency.value = freq;
                gain.gain.value = 0.15;
                osc.start();
                gain.gain.exponentialRampToValueAtTime(0.00001, audioContext.currentTime + 0.3);
                osc.stop(audioContext.currentTime + 0.3);
            }, i * 150);
        });
    } catch(e) {}
}

function playGameOverSound() {
    if (!audioContext) return;
    try {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.frequency.value = 220;
        gain.gain.value = 0.2;
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.00001, audioContext.currentTime + 0.5);
        osc.stop(audioContext.currentTime + 0.5);
    } catch(e) {}
}

// ==================== GAME OVER E VITÓRIA ====================
function gameOver() {
    gameRunning = false;
    playGameOverSound();
    document.getElementById('overlayTitle').textContent = 'GAME OVER';
    document.getElementById('overlayMessage').textContent = 'Você foi derrotado... Tente novamente!';
    document.getElementById('gameOverlay').classList.remove('hidden');
}

function victory() {
    gameRunning = false;
    gameWin = true;
    playVictorySound();
    document.getElementById('overlayTitle').textContent = 'VITÓRIA!';
    document.getElementById('overlayMessage').textContent = 'Parabéns! Você derrotou o chefão Kage!';
    document.getElementById('gameOverlay').classList.remove('hidden');
}

function restartGame() {
    gameRunning = true;
    gameWin = false;
    bossDefeated = false;
    bossSpawned = false;
    boss = null;
    frame = 0;
    cameraX = 0;
    
    player = new Player();
    shurikens = [];
    spawnEnemies();
    
    document.getElementById('gameOverlay').classList.add('hidden');
    document.getElementById('bossStats').classList.add('hidden');
    updateUI();
}

// ==================== CONTROLES ====================
const keys = {
    ArrowLeft: false,
    ArrowRight: false,
    ArrowUp: false,
    KeyX: false,
    KeyZ: false
};

document.addEventListener('keydown', (e) => {
    const code = e.code;
    if (keys.hasOwnProperty(code)) {
        keys[code] = true;
        e.preventDefault();
    }
});

document.addEventListener('keyup', (e) => {
    const code = e.code;
    if (keys.hasOwnProperty(code)) {
        keys[code] = false;
        e.preventDefault();
    }
});

// Mobile controls
const btnLeft = document.getElementById('btnLeft');
const btnRight = document.getElementById('btnRight');
const btnJump = document.getElementById('btnJump');
const btnAttack = document.getElementById('btnAttack');
const btnShuriken = document.getElementById('btnShuriken');

if (btnLeft) {
    btnLeft.addEventListener('touchstart', () => player.move(-1));
    btnLeft.addEventListener('mousedown', () => player.move(-1));
    btnRight.addEventListener('touchstart', () => player.move(1));
    btnRight.addEventListener('mousedown', () => player.move(1));
    btnJump.addEventListener('touchstart', () => player.jump());
    btnJump.addEventListener('mousedown', () => player.jump());
    btnAttack.addEventListener('touchstart', () => player.attack());
    btnAttack.addEventListener('mousedown', () => player.attack());
    btnShuriken.addEventListener('touchstart', () => player.throwShuriken());
    btnShuriken.addEventListener('mousedown', () => player.throwShuriken());
}

// Mostrar controles mobile em dispositivos touch
if ('ontouchstart' in window) {
    document.getElementById('mobileControls').classList.remove('hidden');
}

function handleInput() {
    if (!gameRunning) return;
    
    if (keys.ArrowLeft) player.move(-1);
    if (keys.ArrowRight) player.move(1);
    if (keys.ArrowUp) player.jump();
    if (keys.KeyX) player.attack();
    if (keys.KeyZ) player.throwShuriken();
}

// ==================== LOOP PRINCIPAL ====================
function update() {
    if (!gameRunning) return;
    
    player.update();
    handleInput();
    
    for (let enemy of enemies) {
        enemy.update(player);
    }
    
    for (let i = 0; i < shurikens.length; i++) {
        shurikens[i].update();
        if (!shurikens[i].active) {
            shurikens.splice(i, 1);
            i--;
        }
    }
    
    checkBossSpawn();
    if (boss && boss.active) {
        boss.update(player);
    }
    
    updateCollisions();
    updateCamera();
}

function draw() {
    drawBackground();
    
    // Desenhar plataformas (simplificado)
    ctx.fillStyle = '#a0522d';
    ctx.fillRect(300 - cameraX, GROUND_Y - 80, 120, 20);
    ctx.fillRect(700 - cameraX, GROUND_Y - 130, 100, 20);
    ctx.fillRect(1200 - cameraX, GROUND_Y - 100, 100, 20);
    ctx.fillRect(1800 - cameraX, GROUND_Y - 80, 120, 20);
    
    // Desenhar inimigos
    for (let enemy of enemies) {
        enemy.draw();
    }
    
    // Desenhar shurikens
    for (let shuriken of shurikens) {
        shuriken.draw();
    }
    
    // Desenhar projéteis do boss
    if (boss && boss.projectiles) {
        for (let proj of boss.projectiles) {
            proj.draw();
        }
    }
    
    // Desenhar boss
    if (boss && boss.active) {
        boss.draw();
    }
    
    // Desenhar jogador
    player.draw();
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// ==================== INICIALIZAÇÃO ====================
function init() {
    player = new Player();
    spawnEnemies();
    updateUI();
    gameLoop();
}

// Iniciar áudio ao primeiro clique
canvas.addEventListener('click', () => {
    initAudio();
});

init();

// Helper: roundRect
if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
        if (w < 2 * r) r = w / 2;
        if (h < 2 * r) r = h / 2;
        this.moveTo(x+r, y);
        this.lineTo(x+w-r, y);
        this.quadraticCurveTo(x+w, y, x+w, y+r);
        this.lineTo(x+w, y+h-r);
        this.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
        this.lineTo(x+r, y+h);
        this.quadraticCurveTo(x, y+h, x, y+h-r);
        this.lineTo(x, y+r);
        this.quadraticCurveTo(x, y, x+r, y);
        return this;
    };
}

// Botão de reinício
document.getElementById('restartButton').addEventListener('click', () => {
    initAudio();
    restartGame();
});
