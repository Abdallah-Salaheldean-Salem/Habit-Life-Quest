# Competitor review (December 2026)

A tester asked what sets Habit Quest apart, whether the classes, gear and
story are gimmicks or part of a design, and whether anyone looked at
competitors. Nobody had. This is that look.

**How it was done.** Store listings, published reviews and the research
papers listed at the end. I did not use each app hands-on, and there were no
user interviews. Prices and limits change often; treat them as approximate.

## The field

| App | Model | What works | Where it fails | Lesson for us |
|---|---|---|---|---|
| **Habitica** | Full RPG. Missed dailies cost health; at zero you lose a level, your gold and a piece of gear. In a party, your misses hurt everyone. | Deep game for people who like games. Parties give social pressure. | Punishes a bad week, which is exactly when people need help. Reviewers say the novelty fades around week three. A "pause damage" setting exists because the core loop hurts. | Our "never punish" rule is the right reaction. But our classes, gear and story are Habitica's layer with the punishment removed, and its novelty problem applies to them too. |
| **Finch** | Care for a pet bird. Goals earn energy; coins buy outfits and furniture. Free core, optional subscription. | Gentle and kind. Many people find it helps on low days. | Slate's reviewer felt they were "feeding the app" rather than caring for themselves, and dropped it first among their friends. | Rewards can become the goal. Anything we add has to point back at the habit, not at itself. |
| **Loop** | Free, open-source tracker. No game. | Habit *strength* score (recent days count more). Skips don't break anything. A daily habit done perfectly reaches 80% in a month. | Plain. No help with *how* to keep a habit. Android only. | Our habit-strength rings already do this, so they aren't unique. Loop is the honest bar for "just a tracker". |
| **Streaks** | Paid once, no subscription. Up to 24 habits. | Completes habits automatically from Apple Health. Supports habits to break. Very low effort to log. | Streak-centred, iOS only. | Logging should take one tap. Habits to break can live in the same list. |
| **Habitify** | Clean tracker with stats on every platform. Free tier limited to about 3 habits; paid tiers. | Polished, reliable reminders, good charts. | Paywall early. Some users report features removed in updates. | No paywall is something we can honestly claim. |
| **Atoms** (from *Atomic Habits*) | Identity-based: each habit is tied to "the person I want to become", with daily lessons. Free with a Pro tier. | Reviewers single out the identity link as motivating. | Small habit limits on free; lessons can feel like content to get through. | The identity idea is the closest thing to what our Legend and classes reach for, without the fantasy wrapper. |
| **Duolingo** (streak design) | Streaks plus streak freezes. Says openly it uses loss aversion. | Very effective at bringing people back daily. | Anxiety about losing the streak. Design writers point to this often. | Freezes and repair help. Fear as the engine doesn't fit "coach, not slot machine". |
| **one sec** | Adds a short pause before you open a chosen app. | A 6-week field study (PNAS 2023, 280 people): people gave up 36% of attempts after the pause, and tried 37% less often by the end. | Only covers phone apps. | **The part that helped most was an easy option to back out.** A short delay also helped. A reflective message did not. This is the evidence for simplifying Resist. |

## Research that bears on our design

- **A missed day doesn't undo a habit.** Lally et al. (2010): missing the
  occasional day did not seriously harm habit formation; many misses did
  lower the ceiling. Reaching "automatic" took anywhere from 18 to about 254
  days, averaging 66. *Supports never-zero, shields, and not leaning on
  streaks.*
- **Showing a broken streak lowers engagement.** Silverman & Barasch
  (*Journal of Consumer Research*, 2023), seven studies: people shown an
  intact streak kept going more than people shown a broken one (in one study
  about 66% against 58%). The drop was smaller when the streak could be
  repaired. *Supports shields and minimum logs; argues against dwelling on a
  break.*
- **Planning when and where works.** Gollwitzer & Sheeran (2006), 94 tests:
  "if X then I'll do Y" plans had a medium-to-large effect on reaching goals
  (d = 0.65). *Our cue feature has the strongest evidence of anything in the
  app.*
- **Game rewards help a little at first, then fade.** Meta-analyses, mostly
  from education, find a small positive effect (g ≈ 0.26) that tends to wear
  off with time. There's no good study of habit apps specifically.
  *The game layer is unproven, not disproven.*
- **Urge surfing is promising but early.** Bowen & Marlatt (2009) found
  smokers given brief mindfulness instructions smoked less, though their
  urge ratings didn't differ. Later work calls the mechanism untested.
  *Don't present Resist as treatment.*

## Where Habit Quest stands, feature by feature

| Feature | Verdict | Why |
|---|---|---|
| Never zero (minimum logs) and shields | **Keep. This is the core.** | Matches Lally and Silverman & Barasch directly. Habitica punishes, Duolingo runs on fear. |
| When-and-where cues | **Keep, and make more of it.** | Best evidence in the app, yet it sits inside the quest form. |
| Habit-strength rings | Keep | Correct, though Loop has the same idea. |
| Ghost Duel (race your own last week) | **Keep. A real differentiator.** | Comparison with yourself and no leaderboard. The tester liked it most. Unproven, but it fits the rest. |
| Buddy | Keep | Small and kind, no shared streak to fail together. |
| Focus timer | Keep | Useful, and nothing to do with the game layer. |
| Resist | **Simplify** | Today: pick a shadow, a 90-second fight, then a check-in. The one sec study says an easy way out and a short delay are what help. A reflective step didn't. |
| Pacts, vows, bounties | Make visible | Self-set commitments that are hidden below the fold. The tester asked to see them at a glance. |
| Classes, Armory, Legend, Renown, shadow forms | **Unproven; move off the main path** | Habitica's layer without the stakes, so the same novelty fade. Risk of Finch's "feeding the app". Could become an optional "story mode". Then the retention data from #68 can show whether it matters. |
| Dawn and Campfire rituals | Keep, simplify the names | Routines are useful. The fantasy names add one more thing to learn. |
| Season Loadout | **Fix** | Seasons were cut, yet the skill tree still shows "Start Season 1". |

**About 15 named systems** greet a new player: Pacts, Dawn, Campfire,
Minimum Viable Day, Season Loadout, Bounty, Vow, Renown, Ghost Duel,
Armory, Legend, Traits, Debuffs, Shadows and the Starting Fire. The trackers
that people keep for years (Loop, Streaks) ask you to learn about three. This
is the main reason the app reads as "LLM-shaped": each part sounds sensible,
none was tested, and there's a name and a slogan for everything.

## A position we could own

As far as this review found, no app combines all of these:

1. **Recovery first.** A bad day costs nothing you've built, backed by the
   research above, stated plainly, with no punishment and no fear of losing a
   streak.
2. **Plan, not just track.** Cues and minimum versions are the main way you
   set up a habit, not an extra field.
3. **Compete only with yourself.** The Ghost Duel, with no leaderboards.
4. **An urge tool built on evidence.** One tap, a short pause, an easy way
   out, and no judgement either way.
5. **Free, no account needed, works offline.** No paywall after three habits.

The game layer can stay for people who enjoy it, but it shouldn't be what
the app *is*. A tester who is allergic to gamification should still find a
good habit app underneath.

## Suggested next steps

1. A **glance strip** at the top of Quests: active pacts, this week's vow, the
   Ghost Duel score. *(mockup first)*
2. **One-tap Resist**: a short pause with breathing, then "it passed" or "not
   this time", both without judgement. Naming the shadow becomes optional,
   afterwards. *(mockup first)*
3. **Fix Season Loadout** so it no longer mentions seasons.
4. **Writing pass**: fewer coined names, fewer slogans, plain labels.
5. Decide whether the game layer becomes an **optional story mode**, then
   use retention data to check.

## Sources

- Habitica: [Wikipedia](https://en.wikipedia.org/wiki/Habitica), [Habitica wiki FAQ](https://habitica.fandom.com/wiki/FAQ), [Habitbox review](https://habitbox.app/blog/habitica-review), [Goals and Progress: Habitica alternatives](https://goalsandprogress.com/habitica-alternatives/)
- Finch: [App Store](https://apps.apple.com/app/1528595748), [Slate review (2026)](https://slate.com/technology/2026/09/finch-app-self-care-wellness-review.html), [Engadget](https://www.engadget.com/apps/this-self-care-virtual-pet-is-helping-me-get-my-act-together-160027169.html), [Mozilla Privacy Not Included](https://www.mozillafoundation.org/en/privacynotincluded/finch-self-care-pet/)
- Loop: [GitHub](https://github.com/iSoron/uhabits), [score discussion](https://github.com/iSoron/uhabits/discussions/689)
- Streaks: [App Store](https://apps.apple.com/us/app/-/id963034692), [The Sweet Setup](https://thesweetsetup.com/apps/best-habit-tracking-app-ios/)
- Habitify: [App Store](https://apps.apple.com/app/1111447047), [TechRadar](https://www.techradar.com/computing/websites-apps/habitify)
- Atoms: [atoms.jamesclear.com](https://atoms.jamesclear.com), [Fortune](https://fortune.com/well/2024/02/14/atomic-habits-james-clear-app-goals-atoms/), [Entrepreneur](https://entrepreneur.com/business-news/james-clears-atoms-app-helps-build-atomic-habits/473491)
- Duolingo: [Duolingo blog on streaks](https://blog.duolingo.com/how-duolingo-streak-builds-habit), [UX Collective: reframing streaks](https://uxdesign.cc/3-reframing-streaks-on-duolingo-5-ideas-for-a-more-healthy-and-flexible-approach-to-language-8fd89545771e)
- one sec: [Grüning et al., PNAS 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC9974409), [Haliburton et al., CHI 2024](https://www.medien.ifi.lmu.de/pubdb/publications/pub/haliburton2024chi/haliburton2024chi.pdf)
- Habit formation: [UCL on Lally et al.](https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit), [Lally & Gardner review](https://pmc.ncbi.nlm.nih.gov/articles/PMC3505409/), [BPS Research Digest](https://bps.org.uk/research-digest/how-form-habit)
- Broken streaks: [Silverman & Barasch, CU Boulder summary](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions), [Psychology Today](https://www.psychologytoday.com/us/blog/ulterior-motives/202306/how-broken-streaks-sap-motivation)
- Implementation intentions: [Gollwitzer & Sheeran 2006 (KOPS)](https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f), [NCI summary](https://cancercontrol.cancer.gov/brp/research/constructs/implementation-intentions)
- Gamification: [Meta-analysis, ETR&D 2023](https://link.springer.com/article/10.1007/s11423-023-10337-7)
- Urge surfing: [Bowen & Marlatt 2009 (PubMed)](https://pubmed.ncbi.nlm.nih.gov/20025372/), [follow-up study](https://pmc.ncbi.nlm.nih.gov/articles/PMC7988491)
