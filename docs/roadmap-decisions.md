# Roadmap decisions

Decisions that shape what gets built next, so they survive between sessions.
The rule behind all of them: Habit Quest is a coach, not a slot machine.
No guilt, no fear of missing out, no grind, nothing bought.

## Weekly boss and loot chests → scrapped

Dropped entirely (December 2026), including the ghost-boss version that
reused the Ghost Duel and the pick-1-of-3 chest. The Ghost Duel, the Vow
and the habit-earned Armory stay as they are.

## Seasons → cut entirely

- "Only this month" is fear of missing out, which goes against the coach rule.
- It needs new art every month.
- The comeback flow already gives lapsed players a fresh start, and legends,
  the Armory and Renown already give long goals.
- At most: a "new month, fresh page" card in the weekly recap, with no reward.

## Party play → "a buddy"

**Build:** one buddy, linked by Character ID. You see their hero and whether
they showed up today, and you can send one tap of encouragement.

**Cut entirely:**
- The shared streak. Your miss would break your friend's streak.
- Showing habits or shadows to friends. Shadows hold addiction data and
  some players keep them on the device only.
- Leaderboards and rankings. Comparison hurts the people who struggle most.
- Chat. Free text needs moderation and abuse reporting.
- The co-op boss and the shared Banner of the Fellowship.

## Order

1. ~~Retention measurement~~ (done, #68). Read it with
   `select * from hq_retention('week');` in the Supabase SQL editor.
2. ~~The buddy~~ (built: one friend by Character ID, hero + showed-up-today +
   streak, one cheer a day as a push).

Seasons stay out.
