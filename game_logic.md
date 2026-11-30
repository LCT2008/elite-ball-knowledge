# Game Logic

## Objective

Guide the ball through the current level and into its target region. Completing a level awards points; points are added to the total score.

## Level Start and Ball Movement

1. Each level defines safe spawn points and a set of launch directions that have been checked for reachability.
2. At the start of a level, choose a spawn point and launch direction at random. The ball launches automatically at the level's configured speed.
3. The ball moves at a constant speed in a straight line between collisions. Gravity is disabled.
4. Solid surfaces reflect the ball's velocity across the collision surface, preserving its speed.
5. Levels must ensure every allowed spawn-and-direction combination can eventually reach the target. Spawn points must not overlap solid surfaces, traps, portals, buttons, or the target.

## Map Objects

- **Tasks:** Entering a task region marks that task complete. Tasks are optional and do not prevent level completion.
- **Portals:** Entering a portal moves the ball to its paired portal. The ball keeps its direction and speed and appears outside the exit trigger to prevent an immediate re-entry.
- **Buttons:** The first entry into a button region activates its mapped level change. Each button activates at most once per level.
- **Traps:** Each entry into a trap adds one penalty. Leaving and entering the same trap again counts as another entry. Traps do not change the ball's movement.
- **Target:** Entering the target completes the level, whether or not optional tasks have been completed. The ball stops and the level timer ends.

Trigger objects do not act as solid surfaces unless a level explicitly defines them as solid. Trigger an object once when the ball enters its region, not continuously while the ball overlaps it.

## Level Progression

When a target is reached:

1. Calculate and add the level's points to the total score.
2. Load the next level with its new map layout.
3. Reset the level timer and that level's task, button, and trap state.

The game ends when all configured levels are complete. The final score is the sum of points earned on completed levels.

## Scoring

For each level:

- `s` = elapsed time in seconds, including fractions, from launch to reaching the target.
- `n` = number of trap entries during that level.
- `T = max(1, s + 10n)` = adjusted time in seconds. Trap penalties affect scoring time, not the live timer display.
- `level points = min(50, max(0, round(3000 / T)))`.

The one-second minimum prevents division by zero. The 50-point cap applies even when `T` is less than 60 seconds. Round to the nearest integer; zero points are possible for very long times.
