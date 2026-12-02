const config = {
    type: Phaser.AUTO,
    width: 1080,
    height: 680,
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

new Phaser.Game(config);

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
        this.setCollideWorldBounds(false);
        this.setImmovable(true);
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
    constructor(scene, object) {
        this.ball = object;
        this.maxPull = 120;
        this.speedPerPixel = 4;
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
    }
}

function preload() {
    this.load.image('ball', 'assets/ball.png');
    this.load.image('spike', 'assets/spike.png');
    this.load.image('obstacle', 'assets/obstacle.png');
    this.load.image('target', 'assets/target.png');
}

function create() {
    const masterball = new ball(this, 100, 340, 'ball', 16);
    new DragController(this, masterball);
    const barrier = new obstacle(this, 600, 100, 'obstacle', 82, 180);
    const check = new target(this, 950, 350, 'target', 16);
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
            console.log('Oof!');
        });
    }

    this.physics.add.collider(masterball, barrier);
    this.physics.add.overlap(masterball, check, () => {
        console.log('Success!');
    });
}

function score() {

}

function update() {

}