// Configuration object for the game
const config = {
    type: Phaser.AUTO,
    width: 1200,
    height: 600,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 }, // No gravity in the game, only linear motion
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

const game = new Phaser.Game(config);

class level {
    constructor({ ball_player, trap_array, target_array }) {
        this.ball_player = ball_player;
        this.trap_array = trap_array;
        this.target_array = target_array;
    }
    preload_graphics(graphics) {
        this.ball_player.generate_ball_image(graphics);
    }
    create(scene) {
        this.trap_array.forEach(element => {
            element.create_circle(scene);
        });
        this.target_array.forEach(element => {
            element.create_circle(scene);
        });
        this.ball_player.create(scene);
    }
    check(scene) {
        let is_trapped = this.trap_array.some(
            element => element.check_intersect(this.ball_player)
        );
        let is_win = this.target_array.some(
            element => element.check_intersect(this.ball_player)
        );
        return {is_trapped, is_win};
    }
}

class ball {
    constructor(x, y, size) {
        this.x = x;
        this.y = y;
        this.sx = 400;
        this.sy = 400;
        this.size = size;
        this.ball;
    }
    generate_ball_image(graphics) {
        graphics.fillStyle(0xff5733, 1);
        graphics.fillCircle(this.size, this.size, this.size);
        graphics.generateTexture('ball', this.size * 2, this.size * 2);
        graphics.destroy();
    }
    create(scene) {
        this.ball = scene.physics.add.image(this.x, this.y, 'ball');
        // Make the ball bounce when it hits the world boundaries
        this.ball.setCollideWorldBounds(true);
        this.ball.setBounce(1, 1); // Perfect bounce (no energy loss)
        this.ball.setVelocity(this.sx, this.sy); // Initial movement speed
    }
}

class CircleEntity {
    constructor(x, y, size, color, label) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.color = color;
        this.label = label;
    }

    create_circle(scene) {
        scene.add.circle(
            this.x, this.y, this.size, this.color
        ).setStrokeStyle(2, 0xffffff);

        scene.add.text(this.x, this.y, this.label, {
            fontSize: '12px',
            color: '#ffffff'
        }).setOrigin(0.5);
    }

    check_intersect(ball) {
        const distance = Phaser.Math.Distance.Between(
            ball.ball.x,
            ball.ball.y,
            this.x,
            this.y
        );

        return distance <= this.size + ball.size;
    }
}

class trap extends CircleEntity {
    constructor(x, y, size) {
        super(x, y, size, 0xcc3333, 'TRAP');
    }

    activate() {
        console.log("Player trapped!");
    }
}

class target extends CircleEntity {
    constructor(x, y, size) {
        super(x, y, size, 0x33aa55, 'TARGET');
    }

    activate() {
        console.log("Level completed!");
    }
}



const level_1 = new level({
    ball_player: new ball(100, 400, 16),
    trap_array: [
        new trap(500, 200, 30)
    ],
    target_array: [
        new target(625, 300, 40)
    ]
});


function preload() {
    // Generate a simple colored circle texture programmatically so we don't need external image files
    let graphics = this.add.graphics();
    level_1.preload_graphics(graphics);
}

function create() {
    console.log("Traps:", this.trap_array);
    console.log("Targets:", this.target_array);
    this.levelStartTime = this.time.now;
    this.trapCount = 0;
    this.totalScore = 0;
    this.levelComplete = false;
    this.wasInTrap = false;

    this.timerText = this.add.text(16, 16, 'Time: 00:00', {
        fontSize: '24px',
        color: '#ffffff'
    }).setScrollFactor(0).setDepth(1);
    this.scoreText = this.add.text(16, 48, 'Traps: 0 | Total score: 0', {
        fontSize: '20px',
        color: '#ffffff'
    }).setScrollFactor(0).setDepth(1);
    this.resultText = this.add.text(625, 40, '', {
        fontSize: '24px',
        color: '#ffffff',
        align: 'center'
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(1);

    level_1.create(this);
}




function update() {
    if (this.levelComplete) {
        return;
    }

    const elapsedSeconds = timer(this);
    result = level_1.check(this);
    if (result.is_trapped && !this.wasInTrap) {
        this.trapCount += 1;
        this.scoreText.setText(`Traps: ${this.trapCount} | Total score: ${this.totalScore}`);
    }
    this.wasInTrap = result.is_trapped;
    if (result.is_win) { completeLevel(this, elapsedSeconds); }
    // const ballRadius = this.ball.displayWidth / 2;
    // const trapDistance = Phaser.Math.Distance.Between(
    //     this.ball.x,
    //     this.ball.y,
    //     this.trapX,
    //     this.trapY
    // );
    // const insideTrap = trapDistance <= this.trapRadius + ballRadius;

    // if (insideTrap && !this.wasInTrap) {
    //     this.trapCount += 1;
    //     this.scoreText.setText(`Traps: ${this.trapCount} | Total score: ${this.totalScore}`);
    // }
    // this.wasInTrap = insideTrap;

    // const targetDistance = Phaser.Math.Distance.Between(
    //     this.ball.x,
    //     this.ball.y,
    //     this.targetX,
    //     this.targetY
    // );
    // if (targetDistance <= this.targetRadius + ballRadius) {
    //     completeLevel(this, elapsedSeconds);
    // }
}

function timer(scene) {
    const elapsedSeconds = (scene.time.now - scene.levelStartTime) / 1000;
    const displaySeconds = Math.floor(elapsedSeconds);
    const minutes = Math.floor(displaySeconds / 60);
    const seconds = displaySeconds % 60;

    scene.timerText.setText(
        `Time: ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    );
    return elapsedSeconds;
}

function scoring(elapsedSeconds, trapCount) {
    const adjustedTime = Math.max(1, elapsedSeconds + 10 * trapCount);
    return Math.min(50, Math.max(0, Math.round(3000 / adjustedTime)));
}

function completeLevel(scene, elapsedSeconds) {
    if (scene.levelComplete) {
        return;
    }

    scene.levelComplete = true;
    const levelPoints = scoring(elapsedSeconds, scene.trapCount);
    scene.totalScore += levelPoints;
    scene.ball.setVelocity(0, 0);
    scene.scoreText.setText(`Traps: ${scene.trapCount} | Total score: ${scene.totalScore}`);
    scene.resultText.setText(`Level complete! +${levelPoints} points`);
}