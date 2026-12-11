---- MODULE TypingFocus ----
(* Who the player is typing at, as the code has it (casting.js, combat.js, enemies.js, spells.js).
   The target is never stored: every key is checked against the nearest foe that isn't doomed.

   The player is modelled as never making a mistake: they read a foe's runes and type them in order.
   They only change foe when they have finished the runes they read, or have had time to react (React).
   So any fizzle is one the game caused.

   Abstractions: positions are small integers; every sequence starts Len long; a key "matches" only if
   the player and the game agree on the foe, its sequence (gen) and the rune. In the game two different
   runes match by luck about one time in four, so a step that fizzles here CAN fizzle, not MUST.      *)
EXTENDS Integers, FiniteSets
CONSTANTS Foes, MaxX, Len, Knock, Hp,
          Overtake, Splash, Hurts,     \* switches: which kinds of event may happen
          Fixed        \* FALSE: the code as audited (36559f3). TRUE: with followAim and scorchedAt in casting.js
VARIABLES x, hp, doomed, gen, progress, live,   \* each foe; hp = 0 is gone
          forgive,                              \* run.forgive > 0
          aim, burnt,  \* Fixed only: the foe and gen the next rune was for; foes whose runes were just burnt
          hand,     \* what the player is typing: the foe, and the gen, length and place they are at
          stale,    \* why the player's view is out of date: the last change under their hands
          fizzled   \* the reason in `stale` when a key fizzled, or "no"
vars == <<x, hp, doomed, gen, progress, live, forgive, aim, burnt, hand, stale, fizzled>>

Alive(f) == hp[f] > 0
Open == {f \in Foes : Alive(f) /\ ~doomed[f]}
Nearest(S) == CHOOSE f \in S : \A g \in S : x[f] <= x[g]
None == [foe |-> "none", gen |-> 0, len |-> 0, at |-> 0]
Busy == hand.foe # "none"
NoAim == [foe |-> "none", gen |-> 0]
AimAt(S) == IF S = {} THEN NoAim ELSE [foe |-> Nearest(S), gen |-> gen[Nearest(S)]]
\* followAim runs before every key is looked at, so a key never meets a target it hasn't seen.
Followed == ~Fixed \/ aim = AimAt(Open)
Follow ==
  /\ Fixed /\ fizzled = "no" /\ aim # AimAt(Open)
  /\ aim' = AimAt(Open) /\ forgive' = (forgive \/ aim # NoAim)
  /\ UNCHANGED <<x, hp, doomed, gen, progress, live, burnt, hand, stale, fizzled>>

Init ==
  /\ x \in {p \in [Foes -> 1..MaxX] : \A f, g \in Foes : f # g => p[f] # p[g]}
  /\ hp \in [Foes -> 1..Hp]
  /\ doomed = [f \in Foes |-> FALSE] /\ gen = [f \in Foes |-> 0]
  /\ progress = [f \in Foes |-> 0]   /\ live = [f \in Foes |-> Len]
  /\ forgive = FALSE /\ aim = NoAim /\ burnt = {} /\ hand = None /\ stale = "nothing" /\ fizzled = "no"

\* The player looks up and takes the nearest foe: at the start, after finishing one, or on noticing a change.
React ==
  /\ Open # {} /\ fizzled = "no" /\ Followed      \* a step of the game takes 8 ms: nobody reacts sooner
  /\ ~Busy \/ stale # "nothing"
  /\ LET f == Nearest(Open) IN hand' = [foe |-> f, gen |-> gen[f], len |-> live[f], at |-> progress[f]]
  /\ stale' = "nothing"
  /\ UNCHANGED <<x, hp, doomed, gen, progress, live, forgive, aim, burnt, fizzled>>

\* Casting.press with the next rune the player read.
Press ==
  /\ Busy /\ Open # {} /\ fizzled = "no" /\ Followed
  /\ LET e == Nearest(Open)
         right == e = hand.foe /\ gen[e] = hand.gen /\ progress[e] = hand.at
         done == hand.at + 1 >= hand.len
     IN IF right
        THEN /\ progress' = [progress EXCEPT ![e] = @ + 1]
             /\ doomed' = [doomed EXCEPT ![e] = progress[e] + 1 >= live[e]]
             /\ hand' = IF done THEN None ELSE [hand EXCEPT !.at = @ + 1]
             /\ stale' = IF ~done /\ progress[e] + 1 >= live[e] THEN "scorched tail" ELSE stale
             /\ LET cast == progress[e] + 1 >= live[e] IN
                  /\ aim' = IF Fixed /\ cast THEN AimAt(Open \ {e}) ELSE aim
                  /\ forgive' = (forgive \/ (Fixed /\ cast /\ e \in burnt))
             /\ UNCHANGED fizzled
        ELSE /\ hand' = IF done THEN None ELSE [hand EXCEPT !.at = @ + 1]
             /\ fizzled' = IF forgive THEN "no" ELSE stale
             /\ UNCHANGED <<progress, doomed, stale, forgive, aim>>
  /\ UNCHANGED <<x, hp, gen, live, burnt>>

\* What the player's hands are on changed for reason `why`, if they were on f.
Mark(f, why) == IF hand.foe = f THEN why ELSE stale

\* A bolt lands (Combat.hit on its target): it dies, or comes back with new runes, shoved Knock back.
BoltLands(f) ==
  /\ Alive(f) /\ doomed[f] /\ fizzled = "no"
  /\ hp' = [hp EXCEPT ![f] = @ - 1]
  /\ doomed' = [doomed EXCEPT ![f] = FALSE]
  /\ IF hp[f] > 1
     THEN /\ gen' = [gen EXCEPT ![f] = @ + 1] /\ progress' = [progress EXCEPT ![f] = 0]
          /\ live' = [live EXCEPT ![f] = Len]
          /\ x' = [x EXCEPT ![f] = @ + Knock]
          /\ stale' = IF Busy /\ hand.foe # f THEN "knocked-back foe returned" ELSE stale
     ELSE UNCHANGED <<gen, progress, live, x, stale>>
  /\ UNCHANGED <<forgive, aim, burnt, hand, fizzled>>

\* Firebolt, Lightning, Comet: Runes.scorch burns from the end, never the last live rune. No forgiveness.
Scorch(f) ==
  /\ Splash /\ f \in Open /\ fizzled = "no" /\ live[f] - progress[f] > 1
  /\ live' = [live EXCEPT ![f] = @ - 1]
  /\ burnt' = burnt \cup {f}
  /\ UNCHANGED <<x, hp, doomed, gen, progress, forgive, aim, hand, stale, fizzled>>

\* Combat.splash from a bolt: forgives if the foe was being typed or is the target.
SplashHit(f) ==
  /\ Splash /\ f \in Open /\ fizzled = "no"
  /\ hp' = [hp EXCEPT ![f] = @ - 1]
  /\ gen' = [gen EXCEPT ![f] = @ + 1] /\ progress' = [progress EXCEPT ![f] = 0] /\ live' = [live EXCEPT ![f] = Len]
  /\ forgive' = (forgive \/ (~Fixed /\ (progress[f] > 0 \/ f = Nearest(Open))))
  /\ stale' = Mark(f, "splashed")
  /\ UNCHANGED <<x, doomed, aim, burnt, hand, fizzled>>

\* A faster foe passes (bats), or appears in front (a dragon's fireball): f steps ahead of the nearest.
Passes(f) ==
  /\ Overtake /\ fizzled = "no" /\ f \in Open /\ f # Nearest(Open) /\ x[Nearest(Open)] > 0
  /\ x' = [x EXCEPT ![f] = x[Nearest(Open)] - 1]
  /\ stale' = IF Busy THEN "overtaken" ELSE stale
  /\ UNCHANGED <<hp, doomed, gen, progress, live, forgive, aim, burnt, hand, fizzled>>

\* Combat.hurtWizard and repelHorde: the nearest foe is gone and everyone's progress is 0. The queued keys
\* are cleared too, but Casting.update has already emptied the queue by then, so there is nothing to model.
Hurt ==
  /\ Hurts /\ Open # {} /\ fizzled = "no"
  /\ LET f == Nearest(Open) IN
       /\ hp' = [hp EXCEPT ![f] = 0]
       /\ progress' = [g \in Foes |-> IF g \in Open THEN 0 ELSE progress[g]]
  /\ stale' = IF Busy THEN "wizard hurt" ELSE stale
  /\ forgive' = (forgive \/ Fixed)
  /\ UNCHANGED <<x, doomed, gen, live, aim, burnt, hand, fizzled>>

\* Assumes the player reacts within the 0.5 s.
ForgiveEnds == forgive /\ stale = "nothing" /\ forgive' = FALSE
               /\ UNCHANGED <<x, hp, doomed, gen, progress, live, aim, burnt, hand, stale, fizzled>>

Next == Follow \/ React \/ Press \/ Hurt \/ ForgiveEnds
        \/ \E f \in Foes : BoltLands(f) \/ Scorch(f) \/ SplashHit(f) \/ Passes(f)
Spec == Init /\ [][Next]_vars
\* Once a foe is out of reach there's nothing more to learn.
Bound == \A f \in Foes : gen[f] <= Hp /\ x[f] <= MaxX + Knock * Hp

TypeOK == /\ \A f \in Foes : progress[f] \in 0..live[f] /\ live[f] \in 1..Len /\ hp[f] \in 0..Hp
          /\ forgive \in BOOLEAN
\* A doomed foe has had its whole line typed, and is the only kind that has.
DoomedIffTyped == \A f \in Foes : Alive(f) => (doomed[f] <=> progress[f] >= live[f])
\* CLAUDE.md: "effects never cause an unfair fizzle".
NoUnfairFizzle == fizzled = "no"
====
