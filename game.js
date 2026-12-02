const config = {
    type: Phaser.AUTO,
    width: 1000,
    height: 650,
    backgroundColor: '#FFFFFF',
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

        this.setDisplaySize(size * 6, size * 6);
        this.box = scene.add.rectangle(x, y, size * 6 + 24, size * 6 + 24, 0x3399ff, 0.15);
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

        scene.input.on('pointerdown', this.onPointerDown, this);
        scene.input.on('pointermove', this.onPointerMove, this);
        scene.input.on('pointerup', this.onPointerUp, this);
        scene.input.on('pointerupoutside', this.onPointerUp, this);
    }

    onPointerDown(pointer) {
        if (this.launched ||
            !this.ball.body.hitTest(pointer.worldX, pointer.worldY)) {
            return;
        }
        this.anchorX = this.ball.x;
        this.anchorY = this.ball.y;
        this.startPointerX = pointer.worldX;
        this.startPointerY = pointer.worldY;
        this.aiming = true;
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
}

function preload() {
    this.load.image('ball', 'assets/ball.png');
    this.load.image('spike', 'assets/spike.png');
    this.load.image('obstacle', 'assets/obstacle.png');
    this.load.image('target', 'assets/target.png');
    this.load.audio('collision', 'assets/collision.mp3');
    this.load.audio('barrier_hit', 'assets/barrier.mp3');
    this.load.audio('success', 'assets/bravo.mp3');
}

function create() {
    this.run = {
        startedAt: null,
        penaltySeconds: 0,
        reachedTarget: false,
        finished: false,
        trapLastHitAt: new Map()
    };

    this.timerText = this.add.text(16, 16, 'Time: 60', {
        fontSize: '24px',
        fontFamily: '"Press Start 2P"',
        color: '#2c2c2c'
    });

    this.resultText = this.add.text(500, 300, '', {
        fontSize: '32px',
        fontFamily: '"Press Start 2P"',
        color: '#2c2c2c',
        align: 'center',
    }).setOrigin(0.5);

    const masterball = new ball(this, 100, 340, 'ball', 16);
    const barrier = new obstacle(this, 600, 100, 'obstacle', 82, 180);
    const check = new target(this, 900, 350, 'target', 16);
    const trapPositions = [
        { x: 320, y: 500 },
        { x: 460, y: 200 },
        { x: 760, y: 400 }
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

            if (
                this.run.startedAt !== null && (lastHitAt === undefined || now - lastHitAt >= 500)) {
                this.run.trapLastHitAt.set(hitbox, now);
                this.run.penaltySeconds += 5;
                this.sound.play('collision', { volume: 0.5 });
            }
        });
    }

    this.physics.add.collider(masterball, barrier, () => {
        this.sound.play('barrier_hit', { volume: 0.5 });
    });

    this.physics.add.overlap(masterball, check, () => {
        console.log('Success!');
    });

    this.dragController = new DragController(this, masterball, () => {
        this.run.startedAt = this.time.now;
    });
    
    this.add.rectangle(100, 340, 100, 100, 0x55aa55, 0.2);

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

        const elapsed = (this.time.now - this.run.startedAt) / 1000 + this.run.penaltySeconds;

        endRun(this, true, elapsed);
    });
}

function update(time, delta) {
    this.dragController.update(delta);
    if (this.run.startedAt !== null && !this.run.finished) {
        const elapsed =
            (this.time.now - this.run.startedAt) / 1000 +
            this.run.penaltySeconds;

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
        scene.resultText.setText(`Level complete!\nTime: ${elapsedSeconds.toFixed(1)}s\nScore: ${points}`);
        scene.sound.play('success', { volume: 0.9 });
    } else {
        scene.resultText.setText('Game over!');
    }
}