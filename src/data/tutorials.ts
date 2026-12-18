export type Equip = 'barbell' | 'dumbbell' | 'kettlebell' | 'cable' | 'machine' | 'body' | 'wheel';

export interface Tutorial {
  /** Key into MOVES (the animation). */
  move: string;
  equip: Equip;
  steps: string[];
  tip: string;
}

const t = (move: string, equip: Equip, steps: string[], tip: string): Tutorial => ({ move, equip, steps, tip });

/** How-to for every built-in exercise, keyed by exercise id. */
export const TUTORIALS: Record<string, Tutorial> = {
  // ---------- Chest ----------
  'bench-press': t('bench', 'barbell', [
    'Lie on the bench with your eyes under the bar and feet flat on the floor.',
    'Grip the bar a little wider than your shoulders and lift it off the rack.',
    'Lower it slowly to the middle of your chest, then press it back up.',
  ], 'Squeeze your shoulder blades together and keep them pinned to the bench.'),
  'incline-bench': t('incline', 'barbell', [
    'Set the bench to about 30–45 degrees and lie back with feet flat.',
    'Unrack the bar with a grip slightly wider than your shoulders.',
    'Lower it to your upper chest, then press straight up.',
  ], 'Keep your elbows at about 45 degrees from your body, not flared out wide.'),
  'db-bench': t('bench', 'dumbbell', [
    'Sit on the bench with dumbbells on your thighs, then lie back and bring them to your chest.',
    'Press both dumbbells up until your arms are straight.',
    'Lower them slowly until they are level with your chest.',
  ], 'Let the dumbbells come slightly together at the top, but do not clang them.'),
  'chest-fly': t('fly', 'dumbbell', [
    'Lie on a flat bench holding dumbbells above your chest, palms facing each other.',
    'With a slight bend in your elbows, open your arms out wide in an arc.',
    'Stop when you feel a stretch in your chest, then hug them back up.',
  ], 'Keep the elbow bend fixed. The movement happens at your shoulders, not your elbows.'),
  'push-up': t('pushUp', 'body', [
    'Start in a plank with hands just wider than your shoulders.',
    'Lower your chest to the floor, keeping your body in a straight line.',
    'Push the floor away until your arms are straight.',
  ], 'Squeeze your glutes so your hips do not sag. Drop to your knees if you need to.'),
  'dips': t('dip', 'body', [
    'Hold the parallel bars with straight arms and your body lifted.',
    'Bend your elbows and lower yourself until your upper arms are about level with the floor.',
    'Press back up to straight arms.',
  ], 'Lean forward slightly for more chest, stay upright for more triceps.'),
  'decline-bench': t('bench', 'barbell', [
    'Hook your legs into the decline bench and lie back so your head is lower than your hips.',
    'Unrack the bar with a grip slightly wider than your shoulders.',
    'Lower it to your lower chest, then press back up.',
  ], 'Use a spotter or a light weight. Getting the bar off your chest is harder at a decline.'),
  'incline-db-press': t('incline', 'dumbbell', [
    'Set the bench to 30–45 degrees and sit back with a dumbbell on each thigh.',
    'Kick the dumbbells up to your shoulders and press them up.',
    'Lower them slowly to the sides of your upper chest.',
  ], 'Keep your wrists stacked straight over your elbows.'),
  'machine-chest-press': t('chestPressMachine', 'machine', [
    'Adjust the seat so the handles line up with the middle of your chest.',
    'Push the handles forward until your arms are almost straight.',
    'Let them come back slowly until you feel a stretch in your chest.',
  ], 'Keep your back flat against the pad the whole time.'),
  'cable-crossover': t('fly', 'cable', [
    'Set both pulleys high, grab a handle in each hand and step forward.',
    'With soft elbows, bring your hands down and together in front of your hips.',
    'Slowly let your arms open back out to a stretch.',
  ], 'Think of hugging a big tree. Do not turn it into a press.'),
  'pec-deck': t('pecDeck', 'machine', [
    'Sit with your back flat and grab the handles (or put forearms on the pads).',
    'Squeeze your arms together in front of your chest.',
    'Open back out slowly until you feel a stretch.',
  ], 'Pause and squeeze for a second when your hands meet.'),
  'diamond-push-up': t('pushUp', 'body', [
    'Get in a push-up position with your hands together under your chest, thumbs and index fingers making a diamond.',
    'Lower your chest to your hands, keeping elbows close to your body.',
    'Push back up to straight arms.',
  ], 'This is hard. Do it from your knees until you can do 8 good reps.'),

  // ---------- Back ----------
  'deadlift': t('hinge', 'barbell', [
    'Stand with the bar over the middle of your feet, feet hip-width apart.',
    'Push your hips back, grip the bar just outside your legs, and flatten your back.',
    'Stand up by driving through your feet, keeping the bar close to your legs.',
  ], 'Your back should stay flat like a table the whole time. Never round it.'),
  'pull-up': t('pullUp', 'body', [
    'Hang from the bar with hands a little wider than your shoulders, palms facing away.',
    'Pull your chest up toward the bar until your chin is over it.',
    'Lower yourself all the way down with control.',
  ], 'Start each rep by pulling your shoulders down, away from your ears.'),
  'lat-pulldown': t('pulldown', 'cable', [
    'Sit with your thighs under the pad and grab the bar wider than your shoulders.',
    'Pull the bar down to your upper chest, leading with your elbows.',
    'Let it rise slowly until your arms are straight.',
  ], 'Lean back only slightly. Do not swing your body to move the weight.'),
  'barbell-row': t('row', 'barbell', [
    'Hold the bar, soften your knees and hinge forward until your back is almost flat.',
    'Pull the bar to your belly button, driving your elbows back.',
    'Lower it slowly until your arms are straight.',
  ], 'Keep your torso still. If you have to jerk upright, the weight is too heavy.'),
  'db-row': t('row', 'dumbbell', [
    'Put one knee and hand on a bench, holding a dumbbell in the other hand.',
    'Pull the dumbbell up to your hip, keeping your elbow close.',
    'Lower it until your arm is straight, then repeat. Switch sides.',
  ], 'Think of starting a lawnmower, but slow and controlled.'),
  'cable-row': t('cableRow', 'cable', [
    'Sit with feet on the platform, knees slightly bent, and grab the handle.',
    'Sit tall and pull the handle to your stomach, squeezing your shoulder blades.',
    'Let your arms extend forward slowly.',
  ], 'Do not rock back and forth. Your torso stays mostly still.'),
  'face-pull': t('facePull', 'cable', [
    'Set a rope at upper-chest height and hold an end in each hand.',
    'Pull the rope toward your face, splitting the ends apart beside your ears.',
    'Return slowly to straight arms.',
  ], 'Finish with your hands higher than your elbows, like a double bicep pose.'),
  'chin-up': t('pullUp', 'body', [
    'Hang from the bar with hands shoulder-width apart, palms facing you.',
    'Pull up until your chin clears the bar.',
    'Lower yourself slowly to a full hang.',
  ], 'Easier than a pull-up for most people. Use a resistance band if you need help.'),
  't-bar-row': t('row', 'barbell', [
    'Straddle the bar, hinge forward and grab the handle with both hands.',
    'Pull the weight toward your chest, squeezing your back.',
    'Lower it under control until your arms are straight.',
  ], 'Keep your chest up and your back flat, not rounded.'),
  'pendlay-row': t('row', 'barbell', [
    'Bend over until your back is flat and parallel to the floor, bar on the ground.',
    'Pull the bar explosively to your lower chest.',
    'Lower it back to the floor and reset before each rep.',
  ], 'Every rep starts from the floor. That pause keeps your form honest.'),
  'straight-arm-pulldown': t('straightArm', 'cable', [
    'Stand facing a high pulley, hinge slightly and grab the bar with straight arms.',
    'Sweep the bar down to your thighs in an arc, keeping your arms straight.',
    'Let it rise slowly back to eye level.',
  ], 'Your elbows stay locked in a slight bend. All the movement is at the shoulders.'),
  'rack-pull': t('hinge', 'barbell', [
    'Set the bar on the rack pins or blocks at about knee height.',
    'Grip it just outside your legs with a flat back.',
    'Stand up tall, squeezing your glutes at the top, then lower it back to the pins.',
  ], 'A shorter deadlift. Great for the upper back, but do not let the extra weight round your spine.'),
  'back-extension': t('hinge', 'body', [
    'Set the pad just below your hips and hook your heels under the foot pads.',
    'Cross your arms and lower your upper body forward.',
    'Lift back up until your body is in a straight line. Do not go further.',
  ], 'Hold a weight plate to your chest once bodyweight gets easy.'),

  // ---------- Shoulders ----------
  'ohp': t('press', 'barbell', [
    'Stand holding the bar on the front of your shoulders, hands just wider than shoulders.',
    'Press the bar straight up, moving your head back slightly to let it pass.',
    'Lock out overhead, then lower it back to your shoulders.',
  ], 'Squeeze your glutes and abs so you do not lean back.'),
  'db-shoulder-press': t('press', 'dumbbell', [
    'Sit or stand holding dumbbells at shoulder height, palms forward.',
    'Press them up until your arms are straight.',
    'Lower them slowly back to your shoulders.',
  ], 'Do not let the dumbbells drift forward. Keep them stacked over your elbows.'),
  'lateral-raise': t('lateral', 'dumbbell', [
    'Stand holding light dumbbells at your sides.',
    'Raise your arms out to the side until they are level with your shoulders.',
    'Lower them slowly back down.',
  ], 'Lead with your elbows and keep the weight light. Swinging means it is too heavy.'),
  'rear-delt-fly': t('lateral', 'dumbbell', [
    'Hinge forward at the hips until your chest faces the floor, dumbbells hanging down.',
    'With a slight elbow bend, raise your arms out to the sides.',
    'Lower them slowly.',
  ], 'Think about pushing the weights out wide, not squeezing your shoulder blades.'),
  'shrug': t('shrug', 'dumbbell', [
    'Stand holding heavy dumbbells at your sides.',
    'Lift your shoulders straight up toward your ears.',
    'Hold for a second, then lower them all the way down.',
  ], 'Straight up and down. Do not roll your shoulders.'),
  'arnold-press': t('press', 'dumbbell', [
    'Hold dumbbells in front of your shoulders, palms facing you.',
    'As you press up, rotate your palms to face forward.',
    'Reverse the rotation as you lower back down.',
  ], 'Move smoothly. The rotation should finish just as your arms straighten.'),
  'upright-row': t('uprightRow', 'barbell', [
    'Stand holding a bar in front of your thighs, hands about shoulder-width apart.',
    'Pull the bar up along your body to chest height, leading with your elbows.',
    'Lower it slowly.',
  ], 'Stop at chest height. Going higher can pinch your shoulders.'),
  'front-raise': t('frontRaise', 'dumbbell', [
    'Stand holding dumbbells in front of your thighs.',
    'Raise them straight in front of you to shoulder height.',
    'Lower them slowly back down.',
  ], 'Keep a tiny bend in your elbows and do not lean back.'),
  'cable-lateral-raise': t('lateral', 'cable', [
    'Stand side-on to a low pulley and hold the handle with your far hand.',
    'Raise your arm out to the side to shoulder height.',
    'Lower it slowly. Switch sides.',
  ], 'Cables keep tension at the bottom, so go lighter than with dumbbells.'),
  'machine-shoulder-press': t('pressMachine', 'machine', [
    'Adjust the seat so the handles are at shoulder height.',
    'Press the handles up until your arms are straight.',
    'Lower them slowly to shoulder height.',
  ], 'Keep your back against the pad.'),
  'landmine-press': t('press', 'barbell', [
    'Put one end of a barbell in a corner or landmine and hold the other end at your shoulder.',
    'Press it up and forward until your arm is straight.',
    'Lower it back to your shoulder.',
  ], 'Easier on the shoulders than pressing straight overhead.'),

  // ---------- Arms ----------
  'barbell-curl': t('curl', 'barbell', [
    'Stand holding the bar with palms facing forward, hands shoulder-width apart.',
    'Curl the bar up toward your shoulders, keeping your elbows at your sides.',
    'Lower it slowly until your arms are straight.',
  ], 'Do not swing your back. If you have to, the weight is too heavy.'),
  'db-curl': t('curl', 'dumbbell', [
    'Stand holding dumbbells at your sides, palms facing forward.',
    'Curl them up toward your shoulders.',
    'Lower them slowly to straight arms.',
  ], 'Keep your elbows pinned to your sides the whole time.'),
  'hammer-curl': t('curl', 'dumbbell', [
    'Hold dumbbells at your sides with palms facing each other, like holding hammers.',
    'Curl them up while keeping your palms facing in.',
    'Lower them slowly.',
  ], 'Great for forearms and the outer biceps.'),
  'tricep-pushdown': t('pushdown', 'cable', [
    'Stand facing a high pulley and grab the bar or rope.',
    'With elbows tucked at your sides, push down until your arms are straight.',
    'Let it rise slowly until your forearms are about level with the floor.',
  ], 'Only your forearms move. Your elbows stay glued to your sides.'),
  'skull-crusher': t('skull', 'barbell', [
    'Lie on a bench holding a bar (or EZ-bar) straight above your chest.',
    'Bend only your elbows to lower the bar toward your forehead.',
    'Straighten your arms to press it back up.',
  ], 'Go light and slow. Your upper arms stay pointing at the ceiling.'),
  'overhead-tri-ext': t('overheadExt', 'dumbbell', [
    'Hold one dumbbell with both hands straight above your head.',
    'Bend your elbows to lower it behind your head.',
    'Straighten your arms to lift it back up.',
  ], 'Keep your elbows pointing forward, not flaring out.'),
  'close-grip-bench': t('bench', 'barbell', [
    'Lie on the bench and grip the bar about shoulder-width apart.',
    'Lower it to your lower chest, keeping your elbows close to your body.',
    'Press it back up.',
  ], 'Not too narrow. Hands right under your shoulders protects your wrists.'),
  'wrist-curl': t('curl', 'dumbbell', [
    'Sit with your forearms on your thighs, palms up, holding dumbbells past your knees.',
    'Curl your wrists up as high as you can.',
    'Lower them slowly.',
  ], 'Only your wrists move. Use a light weight and high reps.'),
  'preacher-curl': t('curl', 'barbell', [
    'Sit at the preacher bench with the backs of your arms on the pad.',
    'Curl the bar up toward your shoulders.',
    'Lower it slowly until your arms are almost straight.',
  ], 'Do not drop fast at the bottom. Control it all the way down.'),
  'concentration-curl': t('curl', 'dumbbell', [
    'Sit on a bench and rest the back of your arm against your inner thigh.',
    'Curl the dumbbell up toward your shoulder.',
    'Lower it slowly. Switch arms.',
  ], 'Squeeze hard at the top for a second.'),
  'cable-curl': t('curl', 'cable', [
    'Stand facing a low pulley and hold the bar with palms up.',
    'Curl the bar up toward your chest.',
    'Lower it slowly.',
  ], 'The cable keeps tension the whole way, so go slow.'),
  'ez-bar-curl': t('curl', 'barbell', [
    'Hold the EZ-bar on the angled grips, palms facing up.',
    'Curl it up toward your shoulders.',
    'Lower it slowly to straight arms.',
  ], 'The angled bar is easier on your wrists than a straight bar.'),
  'incline-db-curl': t('curl', 'dumbbell', [
    'Sit back on an incline bench with your arms hanging straight down.',
    'Curl the dumbbells up without moving your upper arms.',
    'Lower them all the way down slowly.',
  ], 'The stretch at the bottom is the point. Use a lighter weight.'),
  'reverse-curl': t('curl', 'barbell', [
    'Hold the bar with palms facing down.',
    'Curl it up toward your shoulders.',
    'Lower it slowly.',
  ], 'Builds your forearms. Expect to use much less weight than a normal curl.'),
  'bench-dip': t('benchDip', 'body', [
    'Sit on the edge of a bench, hands beside your hips, and slide your hips off.',
    'Bend your elbows to lower your body until your arms are at about 90 degrees.',
    'Press back up.',
  ], 'Keep your back close to the bench. Bend your knees to make it easier.'),
  'tricep-kickback': t('tricepKickback', 'dumbbell', [
    'Hinge forward and hold a dumbbell with your upper arm tight to your side.',
    'Straighten your arm back until it is fully extended.',
    'Bend it back slowly.',
  ], 'Your upper arm stays still. Only your forearm moves.'),
  'cable-overhead-ext': t('overheadExt', 'cable', [
    'Face away from a low pulley, holding a rope behind your head.',
    'Straighten your arms forward and up.',
    'Bend your elbows slowly to return.',
  ], 'Keep your elbows close to your head.'),
  'farmers-carry': t('carry', 'dumbbell', [
    'Pick up heavy dumbbells or kettlebells, one in each hand.',
    'Stand tall with your shoulders back.',
    'Walk with short, steady steps for a set distance or time.',
  ], 'Do not let the weights pull you sideways. Stay tall like a soldier.'),

  // ---------- Legs ----------
  'squat': t('squat', 'barbell', [
    'Rest the bar on your upper back and stand with feet shoulder-width apart.',
    'Push your hips back and bend your knees to sit down until thighs are about level with the floor.',
    'Drive through your whole foot to stand back up.',
  ], 'Keep your chest up and let your knees follow your toes.'),
  'front-squat': t('frontSquat', 'barbell', [
    'Rest the bar on the front of your shoulders with elbows high.',
    'Sit straight down, keeping your torso upright.',
    'Stand back up, keeping your elbows high.',
  ], 'If your elbows drop, the bar will roll forward.'),
  'leg-press': t('legPress', 'machine', [
    'Sit in the machine with feet shoulder-width on the platform.',
    'Release the safety and lower the platform until your knees are at about 90 degrees.',
    'Push it back up without locking your knees.',
  ], 'Keep your lower back pressed against the seat.'),
  'lunge': t('lunge', 'dumbbell', [
    'Stand tall, holding dumbbells at your sides if you like.',
    'Step forward and lower until both knees are bent to about 90 degrees.',
    'Push off your front foot to come back. Switch legs.',
  ], 'Keep your front knee over your ankle, not far past your toes.'),
  'bulgarian-split-squat': t('lunge', 'dumbbell', [
    'Stand a big step in front of a bench and rest the top of your back foot on it.',
    'Lower your back knee toward the floor.',
    'Drive through your front foot to stand back up. Switch legs.',
  ], 'Most of your weight stays on the front leg.'),
  'leg-extension': t('legExtension', 'machine', [
    'Sit in the machine with the pad on the front of your ankles.',
    'Straighten your legs to lift the pad.',
    'Lower it slowly.',
  ], 'Pause at the top and squeeze your thighs.'),
  'rdl': t('hinge', 'barbell', [
    'Stand holding the bar at your hips, knees slightly bent.',
    'Push your hips back and slide the bar down your legs until you feel a hamstring stretch.',
    'Squeeze your glutes to stand back up.',
  ], 'Your knees barely bend. It is a hip hinge, not a squat.'),
  'leg-curl': t('legCurl', 'machine', [
    'Lie face down with the pad just above your heels.',
    'Curl your heels up toward your glutes.',
    'Lower them slowly.',
  ], 'Keep your hips pressed into the bench.'),
  'hip-thrust': t('hipThrust', 'barbell', [
    'Sit with your upper back against a bench and a padded bar across your hips.',
    'Drive through your heels to lift your hips until your body is flat like a table.',
    'Lower your hips back down.',
  ], 'Tuck your chin and squeeze your glutes hard at the top.'),
  'calf-raise': t('calfRaise', 'dumbbell', [
    'Stand with the balls of your feet on a step, heels hanging off.',
    'Rise up onto your toes as high as you can.',
    'Lower your heels below the step for a stretch.',
  ], 'Pause at the top and bottom. No bouncing.'),
  'seated-calf-raise': t('seatedCalf', 'machine', [
    'Sit with the pad on your thighs and the balls of your feet on the platform.',
    'Push up onto your toes.',
    'Lower your heels for a full stretch.',
  ], 'Go slow. Calves respond to full range and control.'),
  'goblet-squat': t('frontSquat', 'kettlebell', [
    'Hold a kettlebell or dumbbell against your chest with both hands.',
    'Squat down between your knees, keeping your chest up.',
    'Stand back up.',
  ], 'The best squat to learn first.'),
  'hack-squat': t('hackSquat', 'machine', [
    'Stand on the platform with your back and shoulders against the pads.',
    'Release the safety and bend your knees to lower down.',
    'Push back up through your whole foot.',
  ], 'Feet a bit forward on the platform helps you go deeper.'),
  'sumo-deadlift': t('hinge', 'barbell', [
    'Stand with a wide stance, toes pointing out, bar over the middle of your feet.',
    'Grip the bar inside your knees with a flat back.',
    'Push the floor apart with your feet and stand up.',
  ], 'Push your knees out so they stay in line with your toes.'),
  'step-up': t('stepUp', 'dumbbell', [
    'Stand facing a box or bench, holding dumbbells if you like.',
    'Step up with one foot and drive through that heel to stand on top.',
    'Step down slowly. Switch legs.',
  ], 'Do not push off the bottom foot. Let the top leg do the work.'),
  'walking-lunge': t('lunge', 'dumbbell', [
    'Stand tall with dumbbells at your sides.',
    'Step forward into a lunge until both knees are bent.',
    'Bring your back foot forward into the next lunge and keep walking.',
  ], 'Take long enough steps that your front knee stays over your ankle.'),
  'reverse-lunge': t('lunge', 'body', [
    'Stand tall with feet together.',
    'Step one foot back and lower until both knees are bent.',
    'Push through your front foot to come back. Switch legs.',
  ], 'Easier on the knees than a forward lunge.'),
  'glute-bridge': t('gluteBridge', 'body', [
    'Lie on your back with knees bent and feet flat.',
    'Squeeze your glutes to lift your hips up.',
    'Lower them slowly.',
  ], 'Push through your heels, not your toes.'),
  'cable-kickback': t('kickback', 'cable', [
    'Attach an ankle strap to a low pulley and face the machine.',
    'Kick your leg straight back, squeezing your glute.',
    'Bring it back slowly. Switch legs.',
  ], 'Do not arch your lower back to kick higher.'),
  'hip-abduction': t('abduction', 'body', [
    'Stand tall holding something for balance (or use the machine or a band).',
    'Lift one leg out to the side.',
    'Lower it slowly. Switch legs.',
  ], 'Keep your toes pointing forward, not up.'),
  'good-morning': t('goodMorning', 'barbell', [
    'Rest a light bar on your upper back, knees slightly bent.',
    'Push your hips back and lean forward until your back is almost parallel to the floor.',
    'Squeeze your glutes to stand back up.',
  ], 'Start light. Your back must stay flat.'),
  'jump-squat': t('jumpSquat', 'body', [
    'Stand with feet shoulder-width apart.',
    'Squat down, then jump up as high as you can.',
    'Land softly with bent knees and go straight into the next rep.',
  ], 'Land quietly. Loud landings mean stiff knees.'),
  'kb-swing': t('swing', 'kettlebell', [
    'Stand with feet wide, holding a kettlebell with both hands.',
    'Hike it back between your legs by pushing your hips back.',
    'Snap your hips forward to swing it up to chest height.',
  ], 'The power comes from your hips, not your arms.'),

  // ---------- Core ----------
  'plank': t('plank', 'body', [
    'Rest on your forearms and toes, elbows under your shoulders.',
    'Make a straight line from your head to your heels.',
    'Hold it, breathing normally. Log the seconds as reps.',
  ], 'Squeeze your glutes and abs. Do not let your hips sag or pike up.'),
  'crunch': t('crunch', 'body', [
    'Lie on your back with knees bent and feet flat.',
    'Curl your shoulders off the floor toward your knees.',
    'Lower back down slowly.',
  ], 'Do not pull on your neck. Look at the ceiling.'),
  'hanging-leg-raise': t('hangingLegRaise', 'body', [
    'Hang from a bar with straight arms.',
    'Lift your legs up in front of you until they are level with your hips or higher.',
    'Lower them slowly without swinging.',
  ], 'Bend your knees to make it easier.'),
  'cable-crunch': t('crunch', 'cable', [
    'Kneel facing a high pulley, holding a rope beside your head.',
    'Crunch down by curling your spine, bringing your elbows toward your knees.',
    'Rise back up slowly.',
  ], 'Your hips stay still. Only your spine curls.'),
  'russian-twist': t('russianTwist', 'dumbbell', [
    'Sit with knees bent and lean back slightly, holding a weight.',
    'Rotate your torso to one side, then the other.',
    'Keep going, counting each side as one rep.',
  ], 'Lift your feet off the floor for a harder version.'),
  'sit-up': t('sitUp', 'body', [
    'Lie on your back with knees bent and feet anchored.',
    'Sit all the way up until your chest is near your knees.',
    'Lower back down slowly.',
  ], 'Cross your arms on your chest instead of pulling your head.'),
  'bicycle-crunch': t('bicycle', 'body', [
    'Lie on your back with hands behind your head and legs raised.',
    'Bring one knee in while turning the opposite elbow toward it.',
    'Switch sides in a pedaling motion.',
  ], 'Slow down. Twist with your shoulders, not just your elbows.'),
  'mountain-climber': t('mountainClimber', 'body', [
    'Start in a high plank on your hands.',
    'Drive one knee toward your chest.',
    'Switch legs quickly, like running in place.',
  ], 'Keep your hips low and your shoulders over your hands.'),
  'ab-wheel': t('abWheel', 'wheel', [
    'Kneel holding the ab wheel on the floor under your shoulders.',
    'Roll it forward slowly, lowering your body as far as you can control.',
    'Pull it back to the start using your abs.',
  ], 'Only roll out as far as you can without your lower back sagging.'),
  'dead-bug': t('deadBug', 'body', [
    'Lie on your back with arms up and knees bent over your hips.',
    'Slowly lower one arm overhead and the opposite leg toward the floor.',
    'Bring them back and switch sides.',
  ], 'Keep your lower back pressed into the floor the whole time.'),
  'side-plank': t('plank', 'body', [
    'Lie on your side and prop yourself up on one forearm.',
    'Lift your hips so your body makes a straight line.',
    'Hold, then switch sides. Log seconds as reps.',
  ], 'Stack your feet, or stagger them for more balance.'),
  'lying-leg-raise': t('legRaise', 'body', [
    'Lie on your back with legs straight and hands under your hips.',
    'Raise your legs until they point at the ceiling.',
    'Lower them slowly without touching the floor.',
  ], 'Keep your lower back flat on the floor.'),
  'v-up': t('vUp', 'body', [
    'Lie flat with arms stretched overhead.',
    'Lift your arms and legs at the same time to touch your toes.',
    'Lower back down slowly.',
  ], 'Bend your knees slightly if your hamstrings are tight.'),

  // ---------- Full body ----------
  'burpee': t('burpee', 'body', [
    'From standing, squat down and put your hands on the floor.',
    'Jump your feet back into a plank (add a push-up if you like).',
    'Jump your feet back in and leap up with arms overhead.',
  ], 'Move smoothly rather than fast. Speed comes with practice.'),
  'jumping-jack': t('jumpingJack', 'body', [
    'Stand with feet together and arms at your sides.',
    'Jump your feet out wide while raising your arms overhead.',
    'Jump back to the start and repeat.',
  ], 'Stay light on the balls of your feet.'),

  // ---------- Calisthenics progressions ----------
  'wall-push-up': t('wallPushUp', 'body', [
    'Stand an arm\'s length from a wall and put your hands on it at shoulder height.',
    'Keep your body straight and bend your elbows until your nose nearly touches the wall.',
    'Push back to straight arms.',
  ], 'The further your feet are from the wall, the harder it gets.'),
  'incline-push-up': t('inclinePushUp', 'body', [
    'Put your hands on a sturdy bench, table or step, a little wider than your shoulders.',
    'Walk your feet back until your body is a straight line.',
    'Lower your chest to the edge, then push back up.',
  ], 'Use a lower surface each week until you can do push-ups on the floor.'),
  'knee-push-up': t('kneePushUp', 'body', [
    'Kneel and put your hands on the floor just wider than your shoulders.',
    'Lean forward so your body is a straight line from knees to head.',
    'Lower your chest to the floor, then push back up.',
  ], 'Do not stick your bottom up. Knees, hips and shoulders stay in one line.'),
  'archer-push-up': t('pushUp', 'body', [
    'Start in a push-up with your hands very wide.',
    'Lower toward one hand, keeping the other arm almost straight.',
    'Push back up and switch sides each rep.',
  ], 'The straight arm only helps a little. Most of the work is on the bent arm.'),
  'one-arm-push-up': t('pushUp', 'body', [
    'Start in a push-up with your feet wide and one hand behind your back.',
    'Lower your chest under control, keeping your hips square to the floor.',
    'Push back up. Switch arms each set.',
  ], 'Wide feet make it much easier to balance. Bring them closer as you get stronger.'),
  'dead-hang': t('deadHang', 'body', [
    'Grab a pull-up bar with your palms facing away, hands shoulder-width apart.',
    'Lift your feet and hang with straight arms. Breathe normally.',
    'Hold for the time, then step down.',
  ], 'This builds the grip you need for pull-ups. Use a step to get up to the bar.'),
  'scap-pull': t('scapPull', 'body', [
    'Hang from the bar with straight arms.',
    'Without bending your elbows, pull your shoulders down away from your ears. Your body rises a little.',
    'Slowly let your shoulders go back up.',
  ], 'Your elbows stay straight the whole time. The move is small, that is normal.'),
  'inverted-row': t('invertedRow', 'body', [
    'Lie under a sturdy waist-high bar or table edge and grab it with straight arms.',
    'Keep your body straight with your heels on the floor.',
    'Pull your chest up to the bar, then lower slowly.',
  ], 'Bend your knees to make it easier, or raise your feet to make it harder.'),
  'negative-pull-up': t('pullUp', 'body', [
    'Use a step or a jump to get your chin over the bar.',
    'Lower yourself as slowly as you can, taking 3 to 5 seconds.',
    'Step back up and repeat.',
  ], 'Slow lowering builds the strength for your first full pull-up.'),
  'chair-squat': t('chairSquat', 'body', [
    'Stand in front of a chair with feet shoulder-width apart.',
    'Sit back and down until you lightly touch the seat.',
    'Stand back up by pushing through your whole foot.',
  ], 'Do not drop onto the chair. Just touch it and stand back up.'),
  'air-squat': t('airSquat', 'body', [
    'Stand with feet shoulder-width apart and toes turned out a little.',
    'Reach your arms forward and sit your hips back and down until your thighs are level with the floor.',
    'Stand up tall, squeezing your glutes at the top.',
  ], 'Keep your heels down and your knees pointing the same way as your toes.'),
  'pistol-squat': t('pistol', 'body', [
    'Stand on one leg with the other leg held straight out in front.',
    'Reach your arms forward and squat down on the standing leg as low as you can.',
    'Stand back up without letting the lifted foot touch the floor.',
  ], 'Hold a door frame or squat down to a chair until you are strong enough.'),
  'hollow-hold': t('hollowHold', 'body', [
    'Lie on your back with arms overhead.',
    'Press your lower back into the floor and lift your shoulders and legs a little off the floor.',
    'Hold the banana shape and keep breathing.',
  ], 'If your lower back lifts, bend your knees or raise your legs higher.'),
  'hanging-knee-raise': t('hangingKneeRaise', 'body', [
    'Hang from a pull-up bar with straight arms.',
    'Bring your knees up toward your chest without swinging.',
    'Lower your legs slowly.',
  ], 'Once 12 feel easy, straighten your legs to make it a hanging leg raise.'),
  'l-sit': t('lSit', 'body', [
    'Sit between two sturdy chairs, parallettes or on the floor with hands beside your hips.',
    'Press down with straight arms to lift your bottom up.',
    'Lift your straight legs in front of you and hold.',
  ], 'Start with one knee bent, or both knees tucked, until you can hold straight legs.'),
  'negative-dip': t('dip', 'body', [
    'Jump or step up to the top of the dip bars with straight arms.',
    'Lower yourself as slowly as you can until your shoulders are just below your elbows.',
    'Step back up and repeat.',
  ], 'Take 3 to 5 seconds to lower. Stop if you feel a pinch in the front of your shoulder.'),
  'pike-push-up': t('pikePushUp', 'body', [
    'Start in a push-up, then walk your feet in and lift your hips high into an upside-down V.',
    'Bend your elbows and lower the top of your head toward the floor in front of your hands.',
    'Push back up to straight arms.',
  ], 'Put your feet on a step to make it harder and closer to a handstand push-up.'),
  'wall-handstand': t('wallHandstand', 'body', [
    'Put your hands on the floor a foot from a wall, with your back to the wall.',
    'Walk your feet up the wall and your hands closer until your body is straight and your chest faces the wall.',
    'Push the floor away and hold, then walk back down.',
  ], 'Facing the wall teaches a straighter line than kicking up with your back to it.'),
  'handstand': t('handstand', 'body', [
    'Kick up into a handstand with your hands shoulder-width apart.',
    'Stack hips over shoulders and squeeze your legs together.',
    'Balance by pressing with your fingers. Cartwheel out if you tip over.',
  ], 'Practice the cartwheel bail first so falling is never scary.'),
  'handstand-push-up': t('handstandPushUp', 'body', [
    'Kick up to a handstand against a wall.',
    'Bend your elbows and lower the top of your head toward the floor.',
    'Press back up to straight arms.',
  ], 'Put a folded towel under your head and only go as low as you can press back from.'),
};

/** A video search for any exercise (built-in or custom). */
export const videoSearchUrl = (name: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`how to do ${name} proper form`)}`;
