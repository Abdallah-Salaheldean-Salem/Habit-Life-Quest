# Roadmap decisions

Decisions that shape what gets built next, so they survive between sessions.
The rule behind all of them: Habit Quest is a coach, not a slot machine.
No guilt, no fear of missing out, no grind, nothing bought.

## Weekly boss and loot chests → "the ghost-boss"

**Build:** your Ghost Duel ghost (last week's you) *is* the weekly boss. Your
quests drain its HP bar all week. Beat it and you open a chest: **pick 1 of 3**
items you don't own yet.

**Cut entirely:**
- A separate weekly boss. The Ghost Duel and the Vow are already weekly
  systems; a third would split attention.
- Bosses weak to one stat. It's another rule to learn for a small nudge.
- Embers and duplicates. Embers would be a currency, and gear already
  tempers with use. Chests offer only items you don't own, so duplicates
  can't happen.
- The pity timer (a guaranteed Epic every 4 chests). Picking 1 of 3 already
  gives control.
- Might and Resolve as boss-only boons. Either point Might at the ghost-boss
  or drop both. No dead "wakes with the weekly boss" text.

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
2. The ghost-boss with chests.
3. The buddy.

Seasons stay out.
