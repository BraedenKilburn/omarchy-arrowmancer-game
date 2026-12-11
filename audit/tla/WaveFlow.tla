---- MODULE WaveFlow ----
(* Waves and Relics.offer: queue/pause/announced/gifts in waves.js with cards/done in relics.js, and the
   foes and bolts that decide when a wave is over. Can a run get stuck, or a choice open mid-fight? *)
EXTENDS Naturals
CONSTANTS MaxWave, PerWave, Gifts, RelicEvery
VARIABLES wave, announced, pause, queue, gifts,
          cards, done,         \* a choice is open; what its callback is
          up, flying,          \* foes to type at, and doomed ones with a bolt on the way, by hit points left
          over, offers         \* offers made for this wave
vars == <<wave, announced, pause, queue, gifts, cards, done, up, flying, over, offers>>
Foes == up[1] + up[2] + flying[1] + flying[2]
Add(c, h, n) == [c EXCEPT ![h] = @ + n]
Sub(c, h) == [c EXCEPT ![h] = @ - 1]

Init == /\ wave = 1 /\ announced = FALSE /\ pause = TRUE /\ queue = 0 /\ gifts \in 0..Gifts
        /\ cards = FALSE /\ done = "none" /\ up = [h \in 1..2 |-> 0] /\ flying = [h \in 1..2 |-> 0]
        /\ over = FALSE /\ offers = 0

Going == ~over /\ ~cards /\ wave <= MaxWave
\* Relics.offer returns false when fewer than two are left to give.
Gift == /\ Going /\ gifts > 0 /\ gifts' = gifts - 1
        /\ cards' \in BOOLEAN /\ done' = IF cards' THEN "gift" ELSE "none"
        /\ UNCHANGED <<wave, announced, pause, queue, up, flying, over, offers>>
PauseEnds == /\ Going /\ gifts = 0 /\ pause /\ pause' = FALSE /\ announced' = TRUE /\ queue' = PerWave
             /\ UNCHANGED <<wave, gifts, cards, done, up, flying, over, offers>>
Spawn == /\ Going /\ gifts = 0 /\ ~pause /\ queue > 0 /\ queue' = queue - 1
         /\ \E h \in 1..2 : up' = Add(up, h, 1)
         /\ UNCHANGED <<wave, announced, pause, gifts, cards, done, flying, over, offers>>
NextWave == wave' = wave + 1 /\ pause' = TRUE /\ offers' = 0
Clear == /\ Going /\ gifts = 0 /\ ~pause /\ queue = 0 /\ Foes = 0
         /\ \/ NextWave /\ UNCHANGED <<cards, done>>
            \/ wave % RelicEvery = 0 /\ cards' = TRUE /\ done' = "next" /\ offers' = offers + 1 /\ UNCHANGED <<wave, pause>>
         /\ UNCHANGED <<announced, queue, gifts, up, flying, over>>
Take == /\ cards /\ cards' = FALSE /\ done' = "none"
        /\ IF done = "next" THEN NextWave ELSE UNCHANGED <<wave, pause, offers>>
        /\ UNCHANGED <<announced, queue, gifts, up, flying, over>>

Fight == ~over /\ ~cards
Cast(h) == /\ Fight /\ up[h] > 0 /\ up' = Sub(up, h) /\ flying' = Add(flying, h, 1)
           /\ UNCHANGED <<wave, announced, pause, queue, gifts, cards, done, over, offers>>
Land(h) == /\ Fight /\ flying[h] > 0 /\ flying' = Sub(flying, h)
           /\ up' = IF h = 2 THEN Add(up, 1, 1) ELSE up
           /\ UNCHANGED <<wave, announced, pause, queue, gifts, cards, done, over, offers>>
Nova == /\ Fight /\ up[1] + up[2] > 0 /\ up' = [h \in 1..2 |-> 0]         \* doomed foes are left to their bolts
        /\ UNCHANGED <<wave, announced, pause, queue, gifts, cards, done, flying, over, offers>>
Reach(h) == /\ Fight /\ up[h] > 0 /\ up' = Sub(up, h) /\ over' \in BOOLEAN
            /\ UNCHANGED <<wave, announced, pause, queue, gifts, cards, done, flying, offers>>

Next == Gift \/ PauseEnds \/ Spawn \/ Clear \/ Take \/ Nova \/ \E h \in 1..2 : Cast(h) \/ Land(h) \/ Reach(h)
\* Time passes, bolts arrive, and every foe is cast at or gets there; the player does choose a relic.
Fair == /\ WF_vars(Gift) /\ WF_vars(PauseEnds) /\ WF_vars(Spawn) /\ WF_vars(Clear) /\ WF_vars(Take)
        /\ \A h \in 1..2 : WF_vars(Cast(h) \/ Reach(h)) /\ WF_vars(Land(h))
Spec == Init /\ [][Next]_vars /\ Fair

ChoiceOnEmptyField == cards => Foes = 0 /\ queue = 0
ChoiceHasCallback == cards <=> done # "none"
OneChoiceAWave == offers <= 1
NoFightBeforeAnnounced == Foes > 0 => announced
RunGoesOn == <>(over \/ wave > MaxWave)
====
