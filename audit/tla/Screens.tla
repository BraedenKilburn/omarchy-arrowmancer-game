---- MODULE Screens ----
(* Round.state with the things that hang off it: runScreens in frame/loop.js, frame/round.js, and
   Wizard.draw. One action is one frame in which one key went down; "?" is Shift, then Slash, some frames later. *)
EXTENDS Naturals
CONSTANTS Days,                \* midnights that may pass
          Fixed                \* FALSE: the code as audited (36559f3). TRUE: as it is now
VARIABLES state, helpFrom, dailyFrom,
          live,                \* a round is in progress
          fallen,              \* the last round ended with no hearts (and no new one began)
          day, shownDay,       \* the date, and the day whose challenge the screen describes
          roundDay,            \* Round.daily: 0 in an ordinary round
          chord                \* a "?" half typed: the state it was begun in, or "no"
vars == <<state, helpFrom, dailyFrom, live, fallen, day, shownDay, roundDay, chord>>

Waiting == state \in {"title", "over"}
Init == /\ state = "title" /\ helpFrom = "title" /\ dailyFrom = "title" /\ live = FALSE /\ fallen = FALSE
        /\ day = 1 /\ shownDay = 1 /\ roundDay = 0 /\ chord = "no"

Start(d) == /\ state' = "playing" /\ live' = TRUE /\ fallen' = FALSE /\ roundDay' = d
            /\ UNCHANGED <<helpFrom, dailyFrom, day, shownDay>>
Show(s) == state' = s /\ UNCHANGED <<live, fallen, day, shownDay, roundDay>>

Slash == IF state = "help" THEN Show(helpFrom) /\ UNCHANGED <<helpFrom, dailyFrom>>
         ELSE IF state # "playing" THEN Show("help") /\ helpFrom' = state /\ UNCHANGED dailyFrom
         ELSE UNCHANGED <<state, helpFrom, dailyFrom, live, fallen, day, shownDay, roundDay>>
Shift == /\ chord = "no" /\ chord' = state
         /\ IF state = "help" /\ ~Fixed THEN Show(helpFrom) /\ UNCHANGED <<helpFrom, dailyFrom>>      \* anyKey()
            ELSE UNCHANGED <<state, helpFrom, dailyFrom, live, fallen, day, shownDay, roundDay>>
Chord == chord # "no" /\ chord' = "no" /\ Slash

Key == /\ chord = "no" /\ UNCHANGED chord
       /\ \/ Waiting /\ Start(0)                                                           \* Space
          \/ /\ Waiting /\ state' = "daily" /\ dailyFrom' = state /\ shownDay' = day       \* T: describeDaily()
             /\ UNCHANGED <<helpFrom, live, fallen, day, roundDay>>
          \/ state = "daily" /\ Start(IF Fixed THEN shownDay ELSE day)                      \* Space: asked the date again
          \/ state = "daily" /\ Show(dailyFrom) /\ UNCHANGED <<helpFrom, dailyFrom>>       \* Esc
          \/ state = "playing" /\ Show("paused") /\ UNCHANGED <<helpFrom, dailyFrom>>
          \/ state = "paused" /\ Show("playing") /\ UNCHANGED <<helpFrom, dailyFrom>>
          \/ state = "help" /\ Show(helpFrom) /\ UNCHANGED <<helpFrom, dailyFrom>>

TowerFalls == /\ state = "playing" /\ state' = "over" /\ live' = FALSE /\ fallen' = TRUE
              /\ UNCHANGED <<helpFrom, dailyFrom, day, shownDay, roundDay, chord>>
Midnight == day <= Days /\ day' = day + 1
            /\ UNCHANGED <<state, helpFrom, dailyFrom, live, fallen, shownDay, roundDay, chord>>

Next == Shift \/ Chord \/ Key \/ TowerFalls \/ Midnight
Spec == Init /\ [][Next]_vars

TypeOK == state \in {"title", "daily", "playing", "paused", "over", "help"} /\ helpFrom # "help" /\ dailyFrom \in {"title", "over"}
\* A round in progress is never lost or doubled by looking at another screen.
RoundKept == live <=> (state \in {"playing", "paused"} \/ (state = "help" /\ helpFrom = "paused"))
\* The challenge played is the one described.
PlayedIsShown == roundDay # 0 => roundDay = shownDay \/ state # "playing"
\* mesh.visible was !(Round.state === 'over' && run.hearts <= 0), and is run.hearts > 0
WizardVisible == IF Fixed THEN ~fallen ELSE ~(state = "over" /\ fallen)
FallenWizardGone == fallen => ~WizardVisible
\* "?" pressed on the help screen closes it.
QuestionMarkClosesHelp == [][(Chord /\ chord = "help") => state' # "help"]_vars
====
