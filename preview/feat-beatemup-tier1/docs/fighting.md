# Fighting

[← docs index](README.md)

How fights play. Each system here has its own setting group in the side panel.

| Section | What's in it |
|---|---|
| [Buttons, guard and damage](#buttons-guard-and-damage) | P / K / S / G, guard, parry, heights, juggles, stun |
| [Combos and cancels](#combos-and-cancels) | chains, motion specials, chase jump, OTG, escalation |
| [Throws, counters and recovery](#throws-counters-and-recovery) | throws, breaks, catch, air recover, tech |
| [Specials](#specials) | rolls, teleport, guard cancel, push block, wake-up, taunt… |
| [Strikes](#strikes) | headbutts, tails, turning moves, projectiles, rising and multi-hit keys |
| [Weapons](#weapons) | picking up, throwing, weapon moves, clashes, dismemberment |
| [Power](#power) | power presets and power scale |
| [Cinema](#cinema) | slow motion, camera, punch-in, knockback scale, film effects |
| [Falls](#falls) | ragdoll and pose falls |
| [Body and movement](#body-and-movement) | foot planting, idle and walk |
| [Planes: 2D and 2.5D](#planes-2d-and-25d) | lanes, depth, dashes |
| [Beat 'em up](#beat-em-up) | attack slots, back attack, food, weapon ammo, crowd throws, depth-wide moves |
| [Stances and styles](#stances-and-styles) | second stances, fighting-style moves |

## Buttons, guard and damage

### Buttons

| Button | Default key | Does |
|---|---|---|
| P | J | punch |
| K | K | kick |
| S | U | special |
| G | L | guard |

**Proximity normals** (optional, `closeRange`, off by default): neutral P or K within that many px of the foe plays the move bound to the **closePunch** / **closeKick** slot instead, if one is bound (animate tab, slots). A button held through a motion already fires the special as it completes, so there is no separate negative-edge setting.

S with a direction is a different special. The motions below play the stick's other four (rush, rising, spin, stomp). The slots are in the editor.

| Input | Special |
|---|---|
| S | palm shot: a ki ball off one palm |
| → S | shoulder charge: shrugs off a hit as it winds up (armor), bounces the foe off a wall |
| ↑ S | jump kick: a leaping flying side kick |
| ↓ S | ground punch: down on one knee into the floor, hits a foe lying there |

### Guard

- **Hold G** to guard against the front only, not from behind. **↓ + G** is a low guard.
- **Parry:** tap G just before a hit (parryWindow). It staggers the attacker.
- **Heights:** high, special high, mid, special mid, low. Each decides what each guard stops; highs pass over a crouching fighter.
- **hits:** toggles in the move panel for stand, crouch and air (all on by default). The move passes through a state that's off. A lying foe is the otg flag's job.
- **Air guard** (airGuard setting, off by default): a jumping fighter holding G blocks every height, unless the move is flagged noAirGuard.

| Parry: G tapped just before the blow | Just guard: G a little earlier, no chip |
| --- | --- |
| ![Parry: G tapped just before the blow](img/anim-parry.png) | ![Just guard: G a little earlier, no chip](img/anim-just-guard.png) |

### Juggle points

**jugglePoints** (0 = no limit) works alongside juggleDecay:

- Each hit on a foe in the air or lying spends the move's **juggle** cost (1 unset) from the foe's pool.
- The pool refills when the foe is back on its feet.
- A hit the foe can't pay for passes through.

The move table shows hits, juggle and the flags.

### Damage

- Moves have **damage**. Health bars sit over the heads.
- **Unblockable** keys: the striking limb glows red while unblockable frames are coming.
- **Chip damage:** per move, or the chip setting.
- **Blockstun** shows light blue on the frame meter.
- **Per-move overrides:** hit stop (stop), blockstun (bstun) and block push (bpush) replace the settings when set.
- K.O. and round reset.

### Range and reach

- **range:** the move's setup distance, where the gallery, the animate preview and the Tests view put the target. 45 px unset; long-reach moves like noodo's spin set more.
- **reach:** widens the strike by that many px around the striking joint. flyingKnee has 6, so the knee lands on a wide body.

### Stagger and dizzy

- A heavy blow **staggers**: the fighter reels.
- Damage fills a **stun meter** (yellow bar). A full one makes the fighter **dizzy** (stars, orange on the meter) until the time runs out or a hit wakes it.

**Scenarios:** vs guard, vs low guard, parry, specials (S).

### Ring out and meter cancel

Optional, each off by default.

- **Ring out** (`ringOut`, a speed in px/s): a fighter knocked flying into the arena's edge at that speed or more is out, a K.O. whatever its health (RING OUT).
- **Meter cancel** (`meterCancel`, `cancelCost`): P+K together during your own move, on hit or whiff, spends super meter to end it at once (CANCEL), free to act. Needs the super meter.
### Stale moves, rage and wake-up throw protection

Optional, each off by default (Stale moves, rage & wake-up settings).

- **Stale moves** (`staleMoves`, `staleN`): each copy of the same move among the attacker's last `staleN` landed hits takes `staleMoves` off its damage (never below 10%).
- **Rage** (`rage`, `rageAt`): at or below `rageAt` of its health, a fighter's hits do `rage` more damage.
- **Wake-up throw protection** (`wakeThrowInv`): for that many seconds after getting up or a tech, a fighter can't be thrown.
### Guard meter, burst and recoverable health

Optional, each off by default (Guard meter, burst & recoverable health settings).

- **Guard meter** (`guardAt`, `guardDrain`, `guardCrushStun`): blocked damage fills a grey bar. A full one crushes the guard (GUARD CRUSH): no guard, helpless for a moment. It drains while not blocking. Just guards don't fill it.
- **Burst** (`burst`, `burstCost`, `burstPush`): in hitstun or blockstun on the ground, **G+S** spends super meter to end the stun at once; the attacker staggers and is blown away (BURST). Needs the super meter.
- **Recoverable health** (`redHealth`, `redDelay`, `redRate`): that fraction of the damage taken is shown light in the health bar and comes back while the fighter is free and untouched for `redDelay` seconds. A K.O. keeps nothing.

## Combos and cancels

### Ways to combo

- **Chains** (setting): **authored** plays only the routes a move's own **next** links name — P / K / S, or a direction held with it (6P, or fwdSpecial / backSpecial / upSpecial / downSpecial for S); **free** drops the authored routes and lets any move that hit chain into any other move not yet used this combo (a magic series); **none** turns chaining off (jump cancels, OTG and special-by-motion cancels still work).
- A move's own **cancel** (move panel) sets which key opens its cancel window; unset, the window opens right after its last active key. This applies under every chains setting.
- **specialCancel** (setting) lets a hit normal cancel into any special the fighter can play, once its cancel window is open — this works even under chains: none, and even for a move with no **next** links of its own.
- **Specials by motion** cancel normals on hit:

| Motion | Special |
|---|---|
| ↓↘→ J | rush |
| →↓↘ J | rising |
| ↓↙← K | spin |
| ↓↘→ K | stomp |

- **Jump cancels** into air combos, with juggle decay.
- **OTG hits** on a fighter lying down. The lie pose rests flat on the floor; with falls = pose it rolls to the angle it lies flattest at.
- **Cancel windows** show purple on the frame meter and the timeline. A key can open the window, or be invincible.

### Chase jump

A Capcom-style jump after a **launcher** (move flag launcher; the stick's 2P). It jumps at once up to the victim's height and steers to it for the air combo.

| chaseJump | Triggers |
|---|---|
| press | ↑ held as it hits, or after |
| auto | by itself |
| off | never |

Scenario: chase jump.

| The chase jump: a launcher followed up at once |
| --- |
| ![The chase jump: a launcher followed up at once](img/anim-chase-jump.png) |

### Combo escalation

Hit stop, shake and zoom that grow with each combo hit; attacks, or the whole game, speeding up (or slowing) along a combo.

By default a little shake and zoom build along a combo (**comboShake** 0.08, **comboZoom** 0.04 per hit), so the finisher lands bigger. Both are drawing only, softened by the [effects](interface.md#effects) preference. The timing ones (**comboStop**, **comboSpeed**, **comboTime**) stay at 0.

### In the experiment tab

- **cancel test** compares chain rules on combo fights.
- **combo fx test** shows each escalation effect on the same air combo.

| A chain: J, J, K |
| --- |
| ![A chain: J, J, K](img/anim-chain.png) |

## Throws, counters and recovery

### Throws

| Input | Throw |
|---|---|
| P+G (J while holding guard) | throw |
| K+G (K while holding guard) | throw2: clinch, into a suplex that lands the victim behind |
| ← held, then P+G | backThrow: backGrab into backToss |
| P+G in the air | airThrow: airGrab into airToss — only catches another airborne fighter |

- A throw has short reach. It goes through guard but misses a crouching fighter, or (on the ground) an airborne one.
- **Air throw:** P+G while airborne is the mirror of the ground throw: only an airborne fighter who is free, not already held, can be caught. A move's **air** flag marks it as the air mirror of **throw** — the check inverts (ground throws need a grounded victim, air throws need an airborne one) and the hold tracks the thrower's height too, so the pair falls together instead of the victim dropping out of the hold.
- The grab names its throw animation, **toss** (a move: `m.throw`), which the THROWER plays (the victim hangs in a generic hurt pose, pinned in front of it); its damage lands on the victim once the hold ends.
- **backToss**'s key marked **turn** swings the held victim round, sliding, to land behind the thrower.
- **Aimed throws:** ← held as the grab actually connects (not just at the press) throws the victim behind instead, whichever grab move caught them — so a plain forward grab can still come out as a back throw if you hold back in time. Forward or neutral keeps the regular toss.
- The victim is held for **techWindow**. The pair isn't pushed apart while held, so neither slides.
- **Break:** the victim presses P+G in time to break free (BREAK). Otherwise it's thrown down.
- Any move can be a custom throw: in animate, the move panel's **throw** row picks which of the character's moves the thrower plays (**new toss move** makes one, starting from the built-in toss, and opens it). A throw move needs no active keys of its own. Bind it to any input, same as a strike.
- **bufferT** setting: the input buffer. A button pressed while busy (in a move, hitstun, a landing) is kept this long and plays as soon as the fighter is free; a block, parry or grab clears it. Default 0.2 s (12 frames).
- **inputLeniency** setting: guard doesn't need to land on the exact same frame as the button — held, or pressed up to this long before it, still throws (S+G likewise, for taunt and stance switches). 0 is the exact same frame, as before.
- **Combo throws:** a throw's own release lands through the normal hit code, so a toss move with **launch** pops the victim into the same juggleable **fly** state any launcher does — it can be followed up like one. Whether the thrower is free in time to do it is a matter of its own recovery against how long the victim stays airborne, same as any launcher: a quick-recovery grab with a generous launch combos more readily than a long, showy swing-around throw like toss or backToss. The stick's own airToss already leaves well over a second of hang time, plenty to chase with an air normal before the foe lands.

### Catch

**← S** is catch, a counter stance. Its catch key answers a mid strike from the front with **reversal**. The key's **catchH** lists the heights it catches. Any move can catch: a key's **catch** flag, and the move panel's **counter** row picks which move answers (**new counter move** makes one, starting from the built-in reversal, and opens it) — its damage lands on the attacker at once.

A move's **counter** can also be the word **MIRROR** instead of a move name: it plays the attacker's own connecting move right back at them, on the catcher's own skeleton, whatever that move actually was - a true mirror/reversal rather than one fixed answer, since what lands depends on the opponent's real attack.

A counter doesn't have to be an attack. Sneeko's own **← S** (substituteCatch → substitute) is a ninja substitution: a strike caught during it answers by warping away (the **warp** key flag) and leaving a stationary decoy — a shot with speed 0 and a short life — right where it stood. No damage of its own, no retaliation: pure escape, like the ninjas in Samurai Shodown.

| Substitution: a caught strike answers by warping away, a decoy left behind |
| --- |
| ![Substitution: a caught strike answers by warping away, a decoy left behind](img/anim-substitution.png) |

| Catch: ← S answers a mid strike with reversal |
| --- |
| ![Catch: ← S answers a mid strike with reversal](img/anim-catch.png) |

### Recovery

- **Air recover:** a fighter knocked flying recovers in the air with G, after airRecover. ← / → held aims the recovery burst that way; unheld it just damps the existing momentum and pops up.
- **Tech:** G just before landing turns the fall into a quick get-up. ← / → held as it lands sends it that way; unheld it recovers back and away from the foe, as before.

### The window's last frame

**lastFrame** (on by default) lets a press on the tech window's last frame still break or tech. techWindow 0.25 = 15 frames gives 16 chances; with lastFrame off, exactly 15. **window edge test** in the experiment tab compares them side by side.

**Scenarios:** throw, back throw, throw break, catch, tech, air recover; break / tech edge and inside (a press on the window's last frame, or one frame before).

**AI:** throws standing guards, tries to break throws and sometimes techs.

| Throw: P+G close | Throw break: P+G while held |
| --- | --- |
| ![Throw: P+G close](img/anim-throw.png) | ![Throw break: P+G while held](img/anim-throw-break.png) |

| Tech: G just before landing | Air recover: G in flight |
| --- | --- |
| ![Tech: G just before landing](img/anim-tech.png) | ![Air recover: G in flight](img/anim-air-recover.png) |

## Specials

The Specials settings have a switch for each one. All of them are moves edited in animate; a negative lunge moves back. The input table's specials pad shows the current scheme's inputs.

### Inputs

**specialScheme** picks the inputs:

| Special | guard scheme | motion scheme |
|---|---|---|
| rolls | G held + → / ← | ↓↘→ S / ↓↙← S |
| teleport | ↓↓ S | →↓↘ S |
| counter | ↖ S / ↙ S | ↓↓ S / ↙ S |
| guard cancel | P in blockstun | → S |
| push block | K in blockstun | ← S |
| turnaround | ↗ S | ↗ S |

### Moving

- **Rolls** (rollFwd, rollBack; move flag roll): tumble through the foe or away from it, invincible and passing through fighters for **rollInv**.
- **Teleport:** reappears **teleportDist** behind the foe at its key marked **warp**, turned to face it, leaving after-images. The key's **warp look** picks how it looks: **jump** (after-images along the jump) or **streak**, a Raiden teleport: the body breaks into sideways streaks that fade where it stood, then flashes in at the new spot and snaps out to full width. The look is drawing only, so both land in the same spot and replay the same online (in the JSON, `warp: true` or `warp: 'streak'`).

| Roll: tumbles through the foe, invincible | Teleport: reappears behind the foe, after-images |
| --- | --- |
| ![Roll: tumbles through the foe, invincible](img/anim-roll-through.png) | ![Teleport: reappears behind the foe, after-images](img/anim-teleport.png) |

### Defending

- **Guard cancel** (guardCancel): strikes back at once from blockstun, invincible as it starts, for **guardCancelCost** health.
- **Push block** (pushBlock): ends the blockstun with a shove that slides the attacker away (**pushBlockForce**).
- **Just guard** (justGuard, in Guard & damage): a guard tapped within **justGuardWindow** before the parry window blocks perfectly: blockstun × **justGuardStun**, no chip, no push on the defender (JUST) — and **justGuardKnock** pushes the attacker back.
- **Counters by height** (counters):
  - **catchHigh** catches a high or special-high strike and answers with **highCounter**, an elbow to the body.
  - **catchLow** catches a low and answers with **lowCounter**, a stamp that knocks down.
  - ← S stays the mid catch.
  - A key's catch heights are toggles under **catches** in animate.

| Guard cancel: strikes back from blockstun | Push block: shoves the attacker away |
| --- | --- |
| ![Guard cancel: strikes back from blockstun](img/anim-guard-cancel.png) | ![Push block: shoves the attacker away](img/anim-push-block.png) |

### Getting up

**Wake-up** (wakeUp; any scheme), while lying:

| Input | Wake-up |
|---|---|
| P / K | gets up attacking (getupAttack: a kick from the floor, invincible as it rises) |
| → / ← | gets up rolling that way |
| G held | stays down up to **wakeDelay** longer |

A knockdown lies **downTime** (Falls) before getting up.

| Wake-up attack: a kick from the floor | Wake-up roll: rolls up and away |
| --- | --- |
| ![Wake-up attack: a kick from the floor](img/anim-wake-up-attack.png) | ![Wake-up roll: rolls up and away](img/anim-wake-up-roll.png) |

### Showing off

- **Taunt** (taunt): ↑ S+G beckons the foe. It's open to any hit while it plays. Off: ↑ S+G switches stance, as S+G does.
- **Win pose** (winPose): after a K.O. the controllers pause and each fighter still standing plays its **win** move.

| Taunt: ↑ S+G beckons the foe | Win pose: the survivor's victory move |
| --- | --- |
| ![Taunt: ↑ S+G beckons the foe](img/anim-taunt.png) | ![Win pose: the survivor's victory move](img/anim-win-pose.png) |

### Powering up

The stick's only other stance, **powered** (S+G). A DBZ-style power-up: fists clench, an aura builds and the screen shakes harder with each key of its transition move (**mainToPowered**), then it fights faster and snappier (speed, dash, tempo, springs) until it's hit or 8 seconds pass.

- It's a stance like any other: the stat buff is **body.stats** on the stance, applied the moment it switches (not gated behind the charge-up finishing — the vulnerability while it plays is the cost).
- **req.exitOn: ['hit']** cancels it early if the charge-up (or the powered stance itself) gets hit; **req.maxT** sends it back to main on its own.
- Reverting (by either of those) is a **setStance(0, 'exit')**, which skips the transition move back — it just snaps back.
- A character can make this part of its own moveset: a stance named anything, a **\<from\>To\<To\>** move for the charge-up, **req.exitOn** / **maxT** to limit it, **body.stats** for the buff.

| Powering up: the aura builds, the screen shakes harder each key |
| --- |
| ![Powering up: the aura builds, the screen shakes harder each key](img/anim-power-up.png) |

### Attacking

- **Pounce** (pounce): ↓ S in the air dives onto a fighter lying on the floor. pounce hits off the ground and lands into its strike; a key's **drop** drives it down.
- **Wall bounce** (move flag wallbounce, on spin and the shoulder charge): the victim bounces back off the wall at **wallBounceSpeed**, popped up, its juggle count reset for a follow-up.

| Pounce: ↓ S in the air dives onto a downed foe | Wall bounce |
| --- | --- |
| ![Pounce: ↓ S in the air dives onto a downed foe](img/anim-pounce.png) | ![Wall bounce](img/anim-wall-bounce.png) |

### Crowd

**flyHits** (off by default; the **pinball** power preset turns it on): a fighter knocked flying normally passes clean through everyone else's body. With it on, it clips whoever it passes through instead, pinball-style through a group - and a clipped fighter can go flying itself and keep the chain going, a real multi-step domino through a crowd.

- **flyKnock** / **flyLaunch**: how much of the flying body's own speed (weight-scaled both ways) is passed on, and whether the clipped fighter is launched or just shoved.
- **flyMinSpeed**: a flier needs real speed to clip anyone, so a weak pop-up can't bowl over a crowd.
- **flyChain**: caps a single flight to one victim, or lets it bowl through several.
- **flyDamageDecay** / **flyChainShake**: each domino hop hits a little gentler than the last, but shakes and zooms the camera a little harder - a 3-person pile-up should look bigger than a single clip even as it deals less damage.

| A thrown fighter dominoes through a crowd (flyHits) |
| --- |
| ![A thrown fighter dominoes through a crowd (flyHits)](img/anim-crowd.png) |

### Turnaround

**turnBack** (↗ S in both schemes) turns the back to the foe, at its key marked **turn**.

- Back turned (away), the fighter can't guard a hit from the front.
- ←, → or ↑, or a move without turns, faces the foe again; a move snaps round first. ↓ crouches with the back still turned.
- A hit taken mid spin leaves it back turned. A get-up faces again.
- The turn itself is kinematic, not a flip: the body eases through a squashed profile (**turnTuck**/**turnWidth**) as it pivots. A bone's **turnSnap** flag (default: on for role **head**) instead mirrors it to face immediately, so the head doesn't squash into the chest mid-turn - a second head, a tail or antennae can opt in the same way.

| Turnaround |
| --- |
| ![Turnaround](img/anim-turnaround.png) |

### The AI

- rolls through some attacks
- teleports from range
- sometimes guard cancels or push blocks
- catches a high or low it sees coming with the matching counter
- taunts a foe lying far off, and sometimes pounces on one lying near
- picks a wake-up as often as it techs

**Scenarios:** roll through, roll back, teleport, guard cancel, push block, just guard, wake-up attack, wake-up roll, high counter, low counter, taunt, win pose, pounce, wall bounce, turnaround.

## Super meter

- **superMeter:** on by default. Landing or taking a hit fills both fighters' meter (power), scaled by **superGain**, up to **superAt**.
- Once full, the neutral special (S, no direction) plays the character's **super** instead of its usual special, and spends the whole meter.
- Every character's super is its own hardest existing special, amplified and armored on the way in — no new animations needed. A meter bar draws under the health bar (and in the top HUD).

**Scenarios:** super showcase.

## Strikes

### Heads, tails and two limbs

- **↗ J** headbutt.
- **← J** palms: both hands strike.
- **← K** a scorpion tail thrust, for gloomo.
- Any move can name one or several striking bones.

### Turning moves

Key flag **turn**; the **turn** / **spin** toggles in animate.

- **turn:** the fighter turns around during that key, its face sweeping through the profile in the key's time.
- **spin** (turn: 2): a whole turn in the key, the back showing halfway. Spinning moves (spin, turnKick, spinElbow, armada and spinKick, a spinning heel kick) wind up through their back and strike facing.
- One turn leaves the back to the foe (turnaround). With a throw victim held, it swings the victim to the other side (back throw).

### Projectiles

The **shots** setting; key flag **shoot**; in animate the shoot toggle and the shot row (look: ki, fire, dark, wave, star; speed, size, life, and under advanced: angle, gravity, bounce, pierce, durability, count, spread, max alive).

- As the shoot key is reached, the move's shot leaves from between its striking limbs.
- It hits with the move's own power, damage, height and stun.
- It's blocked from the side it comes from. A counter can't catch it, and the shooter gets no hit stop.
- **angle** (degrees above level) and **gravity** (px/s²) arc it: launched up, it falls back under gravity instead of flying dead level forever. **bounce** (0–1) is how much speed an arcing shot keeps bouncing off the floor; 0 pops it on landing.
- **pierce** is how many different foes one shot can hit (each only once) before it's spent; the default, 1, pops on the first.
- Two opposing shots that touch clash: each loses one **durability** (default 1, so by default both pop, as before); whichever runs out disappears, so a tougher shot can punch through a weaker one.
- **count** fires that many shots at once, fanned across **spread** degrees of angle (a shotgun-style spread, up/down since the fight plays out sideways).
- A parry **reflects** it (the **reflectShots** setting): it reverses direction and owner instead of just staggering the shooter, so a well-timed parry sends it back at whoever threw it.
- It fizzles at the walls, when its life runs out, or (unless it bounces) on touching the floor.
- One shot per fighter at a time, unless its **shot.maxAlive** says otherwise.
- The boxes view rings its hitbox.
- Specials: **unblockable** (guards and parries can't stop it), **noClash** (passes through opposing shots), **grow** (its size by the end of its life: 2 doubles it, 0.5 halves it) and **homing** (degrees a second it turns toward the nearest foe).
- Spawns: **hitSpark** (an extra spark where it lands), **endSpark** (a spark where its life runs out), **split** (at the end of its life it bursts into that many smaller shots, fanned across **splitSpread** degrees; they live half as long and don't split again). **reflect: false** makes a parry only stop it, even with reflectShots on.
- **parts** (`shot.parts`, edited in animate's [fx edit](modes.md#shots-fx-edit)) splits a shot into shapes: each a `circle` (`dx`, `dy`, `r`) or a `capsule` (`dx`, `dy` to `dx2`, `dy2`, `r` thick), placed from the shot's centre and flipped with facing. Only parts with `hits` (the default) hit fighters or clash with other shots; `hits: false` parts are cosmetic, so a fireball can have a small hitting core inside a big glow. Without parts a shot is one hitting circle its **size**. Moves read their shot, beam and fx into one effects list (`src/engine/effects.js`), which the effects editor builds on.
- The stick's S is **palmShot** (one palm). Its library also has **fireball** (both palms pushed out), **grenade** (an arcing, bouncing lob) and **multiShot** (a three-shot spread).

Scenarios: fireball, fireball clash, fireball reflect, grenade, multi shot.

| A projectile: the fireball | An arc: the grenade bounces once |
| --- | --- |
| ![A projectile: the fireball](img/anim-fireball.png) | ![An arc: the grenade bounces once](img/anim-grenade.png) |

| A spread: three shots fanned up and down | A parry reflects a fireball back |
| --- | --- |
| ![A spread: three shots fanned up and down](img/anim-multi-shot.png) | ![A parry reflects a fireball back](img/anim-fireball-reflect.png) |

### Beams

The **beams** setting; key flag **beam**; in animate the beam toggle and the effect tab (look: laser or fire; width, range, duration, angle, angle to, rehit, follow; parts).

- As the beam key is reached, a straight line holds out from between the striking limbs, as far as its range.
- It hits once, the moment it touches a foe, with the move's own power, damage, height and stun; it keeps showing for the rest of its duration.
- It's blocked from the side it comes from. A counter can't catch it, and the fighter holding it out gets no hit stop.
- One beam per fighter at a time. Unlike a shot, two beams don't cancel each other.
- The boxes view rings its hitbox.
- **parts** (`beam.parts`, in animate's effect tab) splits it into stretches: `from` / `to` along its range (0 the muzzle, 1 its far end), `w` a width multiplier, and `hits` (default on). Only hitting stretches hit, so a beam can hit only at its tip.
- **look** laser or **fire** (a flickering stream that widens toward its end). **angle** / **angleTo** (degrees above level) aim it and sweep it from one to the other across its duration. **rehit** (seconds) hits again while it keeps touching a foe, for a multi-hit stream. **follow** keeps its muzzle on the striking limbs as the keys after it move them.
- The stick's library has **laserBeam** (both palms pushed out, a beam between them), not bound to a key by default.

Scenario: laser beam.

| A beam: the laser |
| --- |
| ![A beam: the laser](img/anim-laser-beam.png) |

### Charging

Key flag **charge**; move field **charge** (dur, timeout, min, max); in animate the charge toggle and the charge row.

- The move holds at its charge key while its button stays held, the striking limbs glowing brighter as it powers up.
- **dur** is the seconds held to reach full power; **timeout** is the most it can be held before it fires anyway, at whatever charge it reached.
- **min** and **max** are the power multiplier at no charge and at full charge: they scale damage, knockback, and a shot or beam's size, speed or reach.
- A plain tap fires at the **min** multiplier — unheld, the move plays exactly as it would without charge.
- The stick's **fireball** and **laserBeam** are chargeable.

### Rising and multi-hit keys

In the key panel: the **rise** slider and the **rehit** toggle.

- **rise** lifts the fighter off the floor as the key starts (rise = upward speed), so a ground move plays on through the air and lands: hadoo's shoryu, sarj's flash kick, zippa's bird kick, lumpo's torpedo.
- **rehit** lets the move hit again whoever it already hit, for multi-hits: zippa's lightning legs, lumpo's hundred slap.

Scenarios: flash kick, lightning legs. A scenario's **chars** names the characters it plays with.

| Flash kick: rise carries the move into the air | Lightning legs: rehit lands a multi-hit move again |
| --- | --- |
| ![Flash kick: rise carries the move into the air](img/anim-flash-kick.png) | ![Lightning legs: rehit lands a multi-hit move again](img/anim-lightning-legs.png) |

### Stretching, thickening and fading bones at a key

Key fields **len**, **thick**, **alpha** (each `{boneId: multiplier}`); in animate the key panel's **stretch**, **girth** and **fade** rows pick the bones and the multiplier.

- **stretch** (len) multiplies a bone's length toward this key, 1 = normal. It eases in from the key before and back out after, just like a pose. A stretched bone also reaches further and its hurtbox grows with it, so a punch down a stretched arm actually lands from range — a Dhalsim limb.
- **girth** (thick) multiplies how thick a bone draws. **fade** (alpha) multiplies how visible it is, 0 = invisible. Both are drawing only; they don't change reach or the hurtbox.
- A bone's whole chain beyond the stretched one moves with it (the forearm stretching also carries the hand), since length feeds forward kinematics like any other bone property.

## Weapons

### Settings

| Setting | Does |
|---|---|
| weapon | none, random, or one type |
| weaponStart | on the floor, or held |
| disarm | the blow power that knocks a weapon loose |
| throwSpeed | how fast a thrown weapon flies |
| throwCharge, throwChargeT | the charged throw's bonus, and how long it takes |

### The weapons

Dagger, sword, axe, bat, nunchucks and whip (both chain weapons: the outer stick or the lash flails on a loose joint, and hangs under gravity at rest), war hammer and staff, drawn in wood and metal.

- A weapon is an extra bone in the front hand, compiled per character and weapon (armed).
- Heavier weapons hit harder and swing slower; whip is very light, so it's fast, with reach close to a staff's.
- A staff or war hammer is held in both hands. **grip2:** the back hand holds it that far along from the front hand (two-bone IK), letting go where it can't reach.
- Every weapon (built-in or custom) is tunable and recreatable, drawn from a short list of shapes — see [Modes: fx](modes.md#fx).
- A weapon can be made **breakable**, with its own **durability**: a clash or a landed hit wears it down, and once it runs out it snaps — gone, not dropped.
- A weapon can also be made **fixed** (claws is): built into a stance's body (that stance's `body.weapon`, see [Modes: character](modes.md#character)) instead of picked up, so it's never disarmed or thrown away. Switching into that stance arms it at once.

### Picking up and throwing

- **P+G over a lying weapon** plays **pickUp**. The weapon slides and turns on the floor so its handle meets the front hand as the key marked **grip** is reached; then it's held.
- **P+G while holding it** plays **weaponThrow**, an overhand arm swing. The weapon leaves the hand at the key marked **release**.
- **Charge:** keep P+G held and the wind-up holds while the throw charges (the weapon glows). After throwChargeT seconds, speed, spin, damage and knockback are up to throwCharge × (POWER). The AI sometimes holds it too.
- A thrown weapon flies, hits its thrower's foes once along its whole drawn length (a staff behind the grip too), then drops.
- pickUp and weaponThrow are weapon moves edited in animate. Unmarked grip / release means the first key.
- A knockdown, or a blow of at least **disarm** power, knocks the weapon loose.
- A severed limb (**dismember**, below), once it settles on the floor, is pickable and throwable the same way.
- A **moveable** prop (see [Modes: play](modes.md#play)) can be grabbed with the same P+G and thrown the same way — it carries no weapon moves, just a throw. A **breakable** one, destroyed, leaves debris behind: a weapon of opportunity from the wreckage, pickable and throwable too.
- A **bounce** prop (ball) is a free body instead of fixed scenery: a strike or a thrown weapon launches it, gravity and a floor/wall bounce take over, and it rolls to a stop with friction.

| Picking up a sword, then slashing |
| --- |
| ![Picking up a sword, then slashing](img/anim-pickup-slash.png) |

### Weapon moves

While held, P / → P / ↓ P play its class's moves:

| Class | P | → P | ↓ P |
|---|---|---|---|
| one-handed pierce | stab | lungeStab | riseStab |
| one-handed slash | slash | chop | lowSlash |
| one-handed blunt | swing | smash | lowSwing |
| two-handed | heavySwing | slam | groundSwing |
| pole | poke | whirl | trip |

- The whole weapon strikes, a staff behind the hand too.
- A swing sweeps the ground it covers between substeps, so a fast whirl can't skip over a body.
- The staff pokes level, whirls a full circle into a high strike (a weapon spun whole turns isn't unwound after) and sweeps low.
- In animate, weapon moves group as **weapon** and are edited in the hand of their class's weapon. Binding one rebinds it for that class (wbinds).

### Clashes

A weapon is never hurt: hits on it pass through to the body. But it clashes (**clash** setting: off, weapons, all):

- Two active strikes that meet, one of them a weapon, cancel each other. Both fighters recoil apart (**clashStun**, **clashPush**).
- An active strike bats a thrown weapon away.

Strikes resolve after every fighter has moved, so strikes in the same frame meet. Blows that land on the same frame all hit: a trade, where both fighters are struck, and a strike beats a throw. The order of the fighters doesn't matter.

The boxes view shows held weapons in amber and flying ones in red.

**AI:** picks weapons up and sometimes throws them.

**Scenarios:** pick up & slash, weapon throw, disarm, sword vs staff ai, weapons ai, weapon clash, deflect.

| Weapon clash: two strikes meet, both recoil |
| --- |
| ![Weapon clash: two strikes meet, both recoil](img/anim-weapon-clash.png) |

### Dismemberment

The **dismember** setting (on by default): a lethal slash severs the limb it struck — arm, leg, tail or head — instead of a plain knockout fall. A hit on the spine goes further: a full cleave, taking everything above it (chest, arms, head) off in one piece, while the hip and legs fall on their own. Either way, the severed piece falls on its own; once it settles it's pickable and throwable like a weapon (above).

## Power

- **Power presets** (settings panel, under Presets): **normal**, **heavy**, **smash** and **pinball**. They set only the hit and bounce settings (powerScale, hitstop, floorBounce, bounces, wallBounce, ceiling, floorGrip), from the defaults to blows that send bodies across the screen, bouncing off the floor, walls and ceiling. The button of the matching set shows as on.
- **powerScale:** one setting that makes every hit more (or less) impactful: knockback, launch, hit stop and screen shake.

## Cinema

The **Cinema** settings film the fight. Their defaults play exactly as before, so replays stay valid.

- **Slow motion:** **slowmoT** and **slowmoRate** set how long the finisher slow motion lasts (slowmo on) and how slow it runs. **slowCounter**, **slowParry** and **slowKO** add slow motion after a counter hit, a parry or the knock-out blow (0 = off).
- **koFreeze:** every fighter freezes this long on the knock-out blow.
- **Shake:** **traumaHit** and **traumaBlock** set how much camera trauma a hit or a block adds; **traumaDecay** sets how fast it wears off. The shake grows with the square of the trauma.
- **Camera:** **camFollow** (how fast it follows), **camMargin** (room around the fighters), **camHeight** (where the floor sits in the view) and **camLead** (look-ahead: it aims where the fighters are heading).
- **punchIn:** a sharp zoom into the fight on heavy blows and finishers.
- **knockScale** and **launchScale** multiply how far and how high hits send bodies; **comboGravity** makes a body juggled in a combo fall faster (above 1) or float (below 1).
- **Drawing only** (the fight plays the same with them on or off): **letterbox** bars, **impactFrames** (a heavy or finishing hit flashes the scene to black-and-white silhouettes for a few frames) and **speedLines** behind a body knocked flying fast.

## Falls

The **falls** setting picks how knocked-down fighters fall.

### Ragdoll

The joints are point masses joined by the bones, with:

- gravity, floor friction (**floorGrip**), wall splats and bounces, joint limits
- a little muscle **tone** pulling toward the fall pose (on its back, arms by its sides). It lets go within a few tenths of a second once the body is on the floor (at once for a K.O.), so it lies limp.
- some slack in the knees and elbows even when fully limp (tone 0), so it lies bent rather than straight
- **topple:** the hit's push lands mostly near the point of impact, so a kick to the head tips the body over and a sweep takes the legs
- it bounces off the floor as a whole **bounces** times

### Pose

**falls: pose** keeps the older keyframed fall. It bounces off the floor (restitution, bounce count) and off the arena walls.

### Ceiling

**ceiling** makes the top of the screen bounce a body back down (0 = none).

Try both in [impact](modes.md#impact).

## Body and movement

### Jumping

Air settings: **wallJump**, **wallJumpPush**, **wallJumpReach** (and the usual jump, double-jump and air-dash ones).

- Jumping next to a wall while airborne is a triangle jump: up at wallJump × jumpVel and away from the wall at wallJumpPush, giving back the air dodge and dash (not the extra jumps). 0 = off.
- It plays **wallJumpLayer** (a movement layer, see [Movement layers](editing.md#movement-layers)): a push off the wall, kicking away from it, blended on top of the regular rise/fall for as long as the kick-off lasts.

| Wall jump: a triangle jump kicks away from the wall |
| --- |
| ![Wall jump: a triangle jump kicks away from the wall](img/anim-wall-jump.png) |

### Foot planting

Feet settings: **plant**, **plantStep**, **plantStepT**, **plantLift**; off by default.

- A foot the animation puts on the floor stays where it landed while the body moves over it. The leg bends to reach it (two-bone IK, the knee bending the way the animation bends it).
- A foot left more than plantStep from where the animation wants it takes a step there, lifted, one foot at a time.
- A foot the animation lifts (kicks, the walk's swinging leg) follows the animation.
- Drawing and hit tests use the planted legs.
- A leg chain that never reaches as low as the body's own lowest point (a short or high-set extra leg) is normally treated as always lifted and never planted. The bone table's **forcePlant** column (a leg's own root bone) overrides that: it plants and steps like any other leg.

### Idle and walk variety

- Each fighter gets its own stance width and idle: weight shift, boxer bounce or sway.
- Steps match leg length, so feet stay planted.
- Walking back takes shorter steps with the guard up.
- A four-legged character trots on diagonal pairs.
- **walk & idle** in character tunes stride, lift, arm swing, lean, the idle style and amount, and breathing (group buttons, experiment).
- **+ → idle loop / walk loop** in animate (the move group) turn the procedural cycle into keyframes to edit like a move. A move named **idle** or **walk** replaces the procedural one (**craneIdle** / **craneWalk** in a stance named crane); delete it to go back.
- **runLayer** (a movement layer): a steep forward lean with both arms swept straight back, held for as long as the run lasts — a ninja run, instead of a sped-up walk cycle.

| Ninja run: a steep forward lean, arms swept back |
| --- |
| ![Ninja run: a steep forward lean, arms swept back](img/anim-ninja-run.png) |

## Planes: 2D and 2.5D

The **plane** setting (lanes and belt are 2.5D):

| plane | Depth | ↑ |
|---|---|---|
| 2d | one line | jumps (↑ pressed with P / K turns the jump squat into an up attack); the air has ↑ / ↓ moves of its own |
| lanes | three sidestep lanes: double tap ↑ / ↓ | sidestep; wide moves like spin still hit |
| belt | a free depth belt: ↑ / ↓ walk in depth | walks in depth |

- Fighters are drawn lower and bigger toward the camera.
- Flat figures only hit within **zReach** of each other's depth, and attacks home in on the target's depth (**zAssist**).
- **Separate movesets.** In 2.5D (VF style) ↑ is a direction with its own moves (9P headbutt) and Space jumps. In 2D, ↑, ↗ or ↖ pressed with J or K is an up attack (8P hammer, 9P headbutt, 7P backfist). The animate panel's input row edits the binds of either (2D / 2.5D).
- **Space** jumps in every plane; with ← / → it's a ninja flip.
- **Dash:** double tap → / ←. A dash passes through opponents for the first **dashPass** seconds, and on through a body it's already inside while the dash lasts, so it crosses a foe backed against the wall. Two fighters level at a wall are pushed apart by which way they move or face, and never into it.
- **Run:** hold on after a dash.
- **AI:** lines up in depth and sidesteps.
- **2.5D test** in the experiment tab runs every plane on sidestep, flip, dash and AI fights.

## Beat 'em up

Optional crowd-fight rules for the 2.5D belt, each off by default (Beat 'em up settings). The **street brawl** scenario (palette: `street brawl`, or `ai street brawl` to watch) turns them all on with endless waves.

| Setting | Default | Does |
|---|---|---|
| `attackSlots` | 0 (off) | At most this many AI fighters close in on one target at a time; the rest wait |
| `waitRange` | 170 | How far (px) a waiting AI stays off its target; on the belt the waiters fan out in front and behind |
| `backAttack` | off | P+K while free on the floor: turn to the nearest foe behind (if any) and spin, hitting around you |
| `backAttackCost` | 4 | Health the back attack costs; it never takes the last point |
| `food` | 0 (off) | Chance (0-1) that a K.O.'d foe or a destroyed prop drops food |
| `foodPickup` | walk | `walk`: walk over food while hurt. `button`: P+G over it, like a weapon (before a weapon pickup or a throw) |
| `foodHeal` | 25 | Health eaten food gives back. Walk over it while hurt; at full health it stays for later |
| `weaponUses` | 0 (unlimited) | Swings a weapon lasts, hit or miss, before it breaks (BREAK): ammo |
| `flyZ` | 1 | Depth reach of a flying body (× `zReach`) for **flyHits**: 2 lets a thrown foe bowl over a crowd spread over the belt |

- **Back attack** plays the character's own `backAttack` move if it has one, else the move bound to its ↓↙← K slot (`spin` on the stick), so a custom character can give it a move of its own.
- **Depth-wide moves:** a move's `wide` flag can be a number, the multiple of `zReach` it reaches in depth (`wide: 2`); `wide: true` stays 3×.
- Food is procedural (a drumstick), like everything else, and is rolled from the fight's seeded random only when `food` is above 0, so replays and netplay stay in sync.

**Examples**

A settings JSON (side panel import, embed `cfg`, or a scenario's `cfg`) for a Golden Axe-style street fight:

```json
{ "plane": "belt", "attackSlots": 2, "backAttack": true, "backAttackCost": 4,
  "food": 0.35, "foodHeal": 25, "weaponUses": 8, "weapon": "random",
  "flyHits": true, "flyZ": 2 }
```

A scenario with it (src/engine/brain.js):

```js
'street brawl': { a: 'human', b: 'ai', waves: true,
  props: [{ type: 'crate', x: 180 }, { type: 'chair', x: 420, z: -30 }],
  cfg: { plane: 'belt', attackSlots: 2, backAttack: true, food: 0.35, weaponUses: 8, flyHits: true, flyZ: 2 } },
```

A character's own back attack and a move that sweeps the whole belt (character JSON):

```js
moves: {
  backAttack: attack({ power: 1.4, damage: 9, hit: ['fh', 'bh'], height: 'mid', knock: 260, wide: 4 }, /* keys */),
}
```

- Only one slot: `{ "attackSlots": 1 }` - enemies take turns, one at a time.
- Food you pick up: `{ "food": 0.5, "foodPickup": "button" }` - P+G over the drumstick eats it.
- Ammo only: `{ "weapon": "random", "weaponUses": 3 }` - three swings, then pick up the next one.

## Stances and styles

### Stances

- A stance's key switches to it: S+G, ↓ S+G, → S+G or ← S+G, picked under the stance buttons. Pressed again, it goes back to main. Stances sharing a key take turns. Saved K+G keys become S+G.
- Each stance has its own pose, its own binds over the main ones, and its own idle / walk loops.
- A stance can have its own body: bones longer, shorter, hidden or added, a size, stats, gait and combo links (see [Stance bodies](editing.md#stance-bodies)).
- A stance can have requirements and limits: where (ground / air), health, cooldown, min and max time, what sends it back to main (hit, knockdown, block, grab), once a round, which moves it allows, and **auto**: no key needed, it switches in and out on its own as the requirements hold or stop (see [Stance requirements](editing.md#stance-requirements)).
- A stance can **fly**: it hovers instead of falling, gravity and the ground suspended, ↑ / ↓ flying up and down instead of jumping.
- Switching can morph: the springs (the default), an automatic blend of the pose and the bone lengths over some frames, or a keyframed transition move (see [Stance transitions](editing.md#stance-transitions)).
- Main (stance 0) is a stance like the others: it can have its own body, and its own requirements (where, health, cooldown, min time, once a round, moves — not max time, exit on or auto, which need somewhere other than main to send it) and fly, picked the same way with main selected. It has no key of its own: it's what pressing a stance's key again goes back to.
- Edit one by picking the stance above the stance pose (character) or in the move group (animate). **group: stance** (and the table's stance column) shows which moves each stance adds.
- More preset poses: southpaw, muay thai, tiger, crane, sumo, drunken.

Every built-in has a second stance in a fighting style, with that style's moves:

| Character | Second stance |
|---|---|
| stick | powered: a DBZ-style power-up (charges, then fights faster and snappier until hit or 8s pass) |
| houndo | feral: a built-in weapon (claws) on the front paws, see [Weapons](#weapons) |
| hadoo | karate |
| grumbo | wrestling |
| jabbo | peekaboo |
| sneeko | shadow |
| zippa | crane: on one leg, kicks from the raised knee |
| hicco | sober: upright kung fu |
| lumpo | shikiri |
| sarj | turtle: crouched, holding the charge |
| noodo | tree |
| gogili | prowl |
| honky | lucha |
| gloomo | menace |

### Fighting-style moves

Unbound: give them an input in the input table.

| Style | Moves |
|---|---|
| boxing | hook, bodyHook, overhand |
| karate | reversePunch, sideKick, knifeHand |
| muay thai | plum (the Thai clinch: a throw that releases into a knee), spinElbow, thaiKick (low) |
| capoeira | armada (spinning, wide), martelo, rasteira (low sweep from the floor) |
| kung fu | chainPunch (three alternating straight punches), tigerClaw (both hands) |
| taekwondo | axeKick (overhead, bounces the victim) |
| wrestling | lariat (running), clinch (a throw into a suplex that lands the victim behind) |

Every built-in move carries its style, so **group: style** shows each style's whole set.
