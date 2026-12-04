const BEST_SCORE_KEY = 'ballGamePersonalBest';

const config = {
    type: Phaser.AUTO,
    width: 1100,
    height: 660,
    backgroundColor: '#FFFFFF',
    input: {
        mouse: {
            target: window,
        },
        windowEvents: false
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 }, // No gravity in the game, only linear motion
            debug: false
        }
    },
    scene: {
        preload,
        create,
        update
    }
};

document.fonts.load('24px "Press Start 2P"')
    .then(() => new Phaser.Game(config))
    .catch(console.error);

class ball extends Phaser.Physics.Arcade.Image {
    constructor(scene, x, y, texture, size = 16) {
        super(scene, x, y, texture);
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setDisplaySize(size * 3, size * 3);
        this.setCollideWorldBounds(true);
        this.setBounce(1);
        this.setVelocity(0, 0);
    }
}

class spike extends Phaser.Physics.Arcade.Image {
    constructor(scene, x, y, texture, size = 16) {
        super(scene, x, y, texture);
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setDisplaySize(size * 5, size * 5);
        this.setCollideWorldBounds(true);
        this.setImmovable(true);

        scene.tweens.add({
            targets: this,
            scaleX: this.scaleX * 1.1,
            scaleY: this.scaleY * 1.1,
            duration: 1500,
            yoyo: true,
            hold: 150,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }
}

class target extends Phaser.Physics.Arcade.Image {
    constructor(scene, x, y, texture, size = 16) {
        super(scene, x, y, texture);
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setDisplaySize(size * 5.5, size * 5.5);
        this.box = scene.add.circle(x, y, (size * 6 + 48)/2, 0x3399ff, 0.15);
        this.setCollideWorldBounds(false);
        this.setImmovable(true);

        scene.tweens.add({
            targets: this,
            scaleX: this.scaleX * 1.1,
            scaleY: this.scaleY * 1.1,
            duration: 1200,
            yoyo: true,
            hold: 150,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }
}

class obstacle extends Phaser.Physics.Arcade.Image {
    constructor(scene, x, y, texture, width='82', height='180', verticalSpeed = 100) {
        super(scene, x, y, texture);
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setDisplaySize(width, height);
        this.setCollideWorldBounds(true);
        this.setImmovable(true);
        this.setBounce(0, 1);
        this.setVelocity(0, verticalSpeed);
    }
}

class DragController {
    constructor(scene, object, onLaunch) {
        this.ball = object;
        this.onLaunch = onLaunch;
        this.maxPull = 250;
        this.speedPerPixel = 10;
        this.acceleration = 100;
        this.maxSpeed = 500;
        this.aiming = false;
        this.launched = false;
        this.guide = scene.add.graphics().setDepth(10);
        this.scene = scene;
        this.windowMoveHandler = this.handleWindowMouseMove.bind(this);
        this.windowUpHandler = this.handleWindowMouseUp.bind(this);
        this.enabled = false;

        scene.input.on('pointerdown', this.onPointerDown, this);
    }
    
    onPointerDown(pointer) {
        if (!this.enabled ||this.launched || !this.ball.body.hitTest(pointer.worldX, pointer.worldY)) {
            return;
        }
        this.anchorX = this.ball.x;
        this.anchorY = this.ball.y;
        this.startPointerX = pointer.worldX;
        this.startPointerY = pointer.worldY;
        this.aiming = true;
        window.addEventListener('mousemove', this.windowMoveHandler);
        window.addEventListener('mouseup', this.windowUpHandler);
    }

    onPointerMove(pointer) {
        if (!this.aiming || !pointer.isDown)
            return;
        this.updateAim(pointer);
        }

    updateAim(pointer) {
        let dx = this.startPointerX - pointer.worldX;
        let dy = this.startPointerY - pointer.worldY;
        const pullLength = Math.hypot(dx, dy);
        if (pullLength > this.maxPull) {
            const scale = this.maxPull / pullLength;
            dx *= scale;
            dy *= scale;
        }

        this.pullX = dx;
        this.pullY = dy;
        this.drawGuide();
    }

    update(delta) {
        if (!this.launched) {
            return;
        }
        const vx = this.ball.body.velocity.x;
        const vy = this.ball.body.velocity.y;
        const currentSpeed = Math.hypot(vx, vy);
        if (currentSpeed === 0) {
            return;
        }
        const nextSpeed = Math.min(
            currentSpeed + this.acceleration * delta / 1000,
            this.maxSpeed
        );
        this.ball.setVelocity(
            (vx / currentSpeed) * nextSpeed,
            (vy / currentSpeed) * nextSpeed
        );
    }

    drawGuide() {
        this.guide.clear();

        const length = Math.hypot(this.pullX, this.pullY);
        if (length == 0) {
            return;
        }
        const directionX = this.pullX / length;
        const directionY = this.pullY / length;

        this.guide.fillStyle(0x333333, 0.6);
        for (let distance = 24; distance <= 192; distance += 24) {
            this.guide.fillCircle(
                this.anchorX + directionX * distance,
                this.anchorY + directionY * distance,
                3
            );
        }
    }

    onPointerUp(pointer) {
        if (!this.aiming) {
            return;
        }
        this.updateAim(pointer);
        this.aiming = false;
        window.removeEventListener('mousemove', this.windowMoveHandler);
        window.removeEventListener('mouseup', this.windowUpHandler);
        this.guide.clear();

        const pullLength = Math.hypot(this.pullX, this.pullY);
        if (pullLength < 8) {
            return;
        }
        
        const speed = Math.min(pullLength * this.speedPerPixel, this.maxSpeed);
        this.ball.setVelocity(
            (this.pullX / pullLength) * speed,
            (this.pullY / pullLength) * speed
        );
        this.launched = true;
        this.onLaunch?.();
    }

    prepareForNextLaunch(x, y) {
        this.ball.body.reset(x, y);
        this.aiming = false;
        this.launched = false;
        this.guide.clear();
    }

    getWorldPointer(event) {
        const canvas = this.scene.game.canvas;
        const rect = canvas.getBoundingClientRect();
        const x = (event.clientX - rect.left) * this.scene.scale.gameSize.width / rect.width;
        const y = (event.clientY - rect.top) * this.scene.scale.gameSize.height / rect.height;
        const point = this.scene.cameras.main.getWorldPoint(x, y);
        return { worldX: point.x, worldY: point.y };
    }

    handleWindowMouseMove(event) {
        if (this.aiming) {
            this.updateAim(this.getWorldPointer(event));
        }
    }

    handleWindowMouseUp(event) {
        if (!this.aiming) {
            return;
        }
        this.onPointerUp(this.getWorldPointer(event));
    }
}


function preload() {
    this.load.image('ball', 'assets/ball.png');
    this.load.image('spike', 'assets/spike.png');
    this.load.image('obstacle', 'assets/obstacle.png');
    this.load.image('target', 'assets/target.png');
    this.load.audio('collision', 'assets/collision.mp3');
    this.load.audio('barrier_hit', 'assets/barrier.mp3');
    this.load.audio('success', 'assets/bravo.mp3');
    this.load.audio('lost', 'assets/lost.mp3');
    this.load.audio('check', 'assets/check.mp3');
    this.load.audio('background_music', 'assets/background_music.mp3');
}

function create() {
    this.run = {
        startedAt: null,
        reachedTarget: false,
        finished: false,
        trapLastHitAt: new Map(),
        lives: 3,
        lastTrapHitAt: -Infinity
    };

    this.timerText = this.add.text(16, 16, 'Time: 60', {
        fontSize: '24px',
        fontFamily: '"Press Start 2P"',
        color: '#2c2c2c'
    });

    this.resultText = this.add.text(550, 300, '', {
        fontSize: '50px',
        fontFamily: '"Press Start 2P"',
        color: '#2c2c2c',
        align: 'center',
    }).setOrigin(0.5);

    this.livesText = this.add.text(16, 56, 'Lives: 3', {
        fontSize: '18px',
        fontFamily: '"Press Start 2P"',
        color: '#2c2c2c'
    });

    const masterball = new ball(this, 100, 340, 'ball', 16).setDepth(5);
    const barrier = new obstacle(this, 600, 100, 'obstacle', 82, 180);
    const check = new target(this, 900, 350, 'target', 16);
    const trapPositions = [
        { x: 320, y: 500 },
        { x: 460, y: 200 },
        { x: 760, y: 350 },
        { x: 860, y: 150 },
    ];

    for (const {x, y} of trapPositions) {
    const spikeVisual = this.add.image(x, y, 'spike').setDisplaySize(70, 70);

        this.tweens.add({
            targets: spikeVisual,
            scaleX: spikeVisual.scaleX * 1.1,
            scaleY: spikeVisual.scaleY * 1.1,
            duration: 1500,
            yoyo: true,
            hold: 150,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        const hitbox = this.add.zone(x, y, 35, 35);
        this.physics.add.existing(hitbox, true);

        this.physics.add.collider(masterball, hitbox, () => {
            const now = this.time.now;
            const lastHitAt = this.run.trapLastHitAt.get(hitbox);

            if (this.run.startedAt !== null && !this.run.finished && (lastHitAt === undefined || now - lastHitAt >= 1000)) {
                this.run.trapLastHitAt.set(hitbox, now);
                this.run.lives -= 1;
                this.livesText.setText(`Lives: ${this.run.lives}`);
                playSfx(this, 'collision', { volume: 0.5 });

                if (this.run.lives <= 0) {
                    const elapsed = (now - this.run.startedAt) / 1000;
                    endRun(this, false, elapsed);
                }
            }
        });
    }

    this.physics.add.collider(masterball, barrier, () => {
        this.sound.play('barrier_hit', { volume: 0.5 });
    });

    this.dragController = new DragController(this, masterball, () => {
        if (this.run.startedAt === null) {
            this.run.startedAt = this.time.now;
        }
    });

    this.physics.add.overlap(masterball, check, () => {
        if (this.run.finished || this.run.reachedTarget) {
            return;
        }

        this.run.reachedTarget = true;
        playSfx(this, 'check', { volume: 0.5 });
        this.dragController.prepareForNextLaunch(check.x, check.y);
    });
    
    this.add.circle(100, 340, 60, 0x55aa55, 0.2);

    const homeZone = this.add.zone(100, 340, 100, 100);
    this.physics.add.existing(homeZone, true);
    this.physics.add.overlap(masterball, check, () => {
        if (this.run.finished || this.run.reachedTarget) {
            return;
        }
        this.run.reachedTarget = true;
    });

    this.physics.add.overlap(masterball, homeZone, () => {
        const centerInside = homeZone.body.hitTest(masterball.x, masterball.y);

        if (!centerInside || !this.run.reachedTarget || this.run.finished) {
            return;
        }

        const elapsed = (this.time.now - this.run.startedAt) / 1000;

        endRun(this, true, elapsed);
    });

    const buttonStyle = {
        fontSize: '20px',
        fontFamily: '"Press Start 2P"',
        color: '#2c2c2c'
    };

    this.replayText = this.add.text(550, 380, 'CLICK TO PLAY AGAIN', buttonStyle)
        .setOrigin(0.5)
        .setVisible(false)
        .setInteractive({ useHandCursor: true });

    this.nextLevelText = this.add.text(550, 440, 'CLICK FOR NEXT LEVEL', buttonStyle)
        .setOrigin(0.5)
        .setVisible(false)
        .setInteractive({ useHandCursor: true });

    for (const button of [this.replayText, this.nextLevelText]) {
        button.on('pointerover', () =>
            button.setStyle({ color: '#e67e22' }).setScale(1.05)
        );
        button.on('pointerout', () =>
            button.setStyle({ color: '#2c2c2c' }).setScale(1)
        );
    }

    this.replayText.on('pointerdown', () => {
        this.scene.restart()
        this.sound.stopAll();
        this.scene.restart();
    });

    this.nextLevelText.on('pointerdown', () => {
        this.nextLevelText.setText('NEXT LEVEL');
        this.sound.stopAll();
        this.scene.restart();
    });

    const bestScore = Number(localStorage.getItem(BEST_SCORE_KEY) ?? 0);

    this.startMenuBackground = this.add.rectangle(550, 330, 1100, 660, 0x000000, 0.8).setDepth(20);

    this.startText = this.add.text(550, 210, 'MASTER BALL\nKNOWLEDGE', {
        fontSize: '70px',
        fontFamily: '"Press Start 2P"',
        color: '#ffffff',
        align: 'center',
    }).setOrigin(0.5).setDepth(21);

    this.personalBestText = this.add.text(550, 330, `PERSONAL BEST: ${bestScore}`, {
        fontSize: '22px',
        fontFamily: '"Press Start 2P"',
        color: '#ffffff'
    }).setOrigin(0.5).setDepth(21);

    this.startButton = this.add.text(550, 440, 'START GAME', {
        fontSize: '40px',
        fontFamily: '"Press Start 2P"',
        color: '#ffffff'
    }).setOrigin(0.5).setDepth(21).setInteractive({ useHandCursor: true });

    this.startButton.on('pointerover', () => {
        this.startButton.setStyle({ color: '#e67e22' }).setScale(1.05);
    });

    this.startButton.on('pointerout', () => {
        this.startButton.setStyle({ color: '#ffffff' }).setScale(1);
    });

    this.startButton.on('pointerdown', () => {
        this.startMenuBackground.setVisible(false);
        this.startText.setVisible(false);
        this.startButton.setVisible(false);
        this.personalBestText.setVisible(false);
        this.physics.world.resume();
        this.dragController.enabled = true;
    });

    this.physics.world.pause();
}

function playSfx(scene, key, config = {}) {
    if (scene.currentSfx) {
        scene.currentSfx.stop();
        scene.currentSfx.destroy();
    }

    scene.currentSfx = scene.sound.add(key, config);
    scene.currentSfx.play();
}

function update(time, delta) {
    this.dragController.update(delta);
    if (this.run.startedAt !== null && !this.run.finished) {
        const elapsed = (this.time.now - this.run.startedAt) / 1000;
        const remaining = 60 - elapsed;
        this.timerText.setText(`Time: ${Math.max(0, Math.ceil(remaining))}`);

    if (elapsed >= 60) {
        endRun(this, false, elapsed);
    }
    }
}

function score(elapsedSeconds) {
    return Math.max(0, Math.floor(60 - elapsedSeconds));
}

function endRun(scene, won, elapsedSeconds) {
    if (scene.run.finished) {
        return;
    }

    scene.run.finished = true;
    scene.physics.world.pause();

    if (won) {
        const points = score(elapsedSeconds);

        scene.resultText.setText(`Level complete!\nTime: ${elapsedSeconds.toFixed(1)}s\nScore: ${points}`).setOrigin(0.5).setDepth(30);
        playSfx(scene, 'success', { volume: 0.9 });
        scene.nextLevelText.setVisible(true);

        const previousBest = Number(localStorage.getItem(BEST_SCORE_KEY) ?? 0);
        const bestScore = Math.max(previousBest, points);

        localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
        scene.personalBestText.setText(`PERSONAL BEST: ${bestScore}`);

        scene.tweens.add({
            targets: scene.resultText,
            scaleX: 1.1,
            scaleY: 1.1,
            duration: 500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    } else {
        scene.resultText.setText('Game over!');
        playSfx(scene, 'lost', { volume: 0.9 });
        scene.replayText.setVisible(true);
        scene.tweens.add({
            targets: scene.resultText,
            scaleX: 1.05,
            scaleY: 1.05,
            duration: 850,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }
}