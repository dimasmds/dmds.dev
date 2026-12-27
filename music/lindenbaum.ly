\include "page.ily"
\paper { system-count = 4 }
\header {
  title = "Der Lindenbaum"
  film = "From Winterreise, heard in The Wind Rises"
  composer = "Franz Schubert, 1827"
  mood = "Moderate"
  folio = "6"
}
\score {
  \new PianoStaff <<
    \new Staff = "up" \absolute {
      \key e \major \time 3/4 \clef treble
      \partial 8 b'8( |
      <b gs' b'>4. <b e' gs'>8 q q | q4 <gs b e'>) r8 <b e'>( | << { fs'4. gs'8 \tuplet 3/2 { a'8 gs' fs' } } \\ { <b e'>2 <b ds'>4 } >> | <gs b e'>8) <gs' b'>( <e' gs'> <gs' b'> <fs' a'> <b fs'>) |
      <b gs' b'>4.( <b e' gs'>8 q q | q4 <gs b e'>) r8 <b e'>( | << { fs'4. gs'8 \tuplet 3/2 { a'8 gs' fs' } } \\ { <b e'>2 <b ds'>4 } >> | <gs b e'>2) r8 e'( |
      <cs' e' fs'>4. q8 <b ds' fs'> q | <e' gs'>8. <fs' a'>16 <gs' b'>4.) q8( | <a' cs''>4. <gs' b'>8 <e' gs'> <b e'> | <b ds' fs'>2) r8 q( |
      <cs' e' fs'>4. q8 <b ds' fs'> q | <e' gs'>8. <fs' a'>16 <gs' b'>4) r8 q( | <gs' e''>4 <gs' b'>8 <e' gs'> <fs' a'>8. <b fs'>16 | <gs b e'>2) s8 \bar "|."
    }
    \new Staff = "down" \absolute {
      \key e \major \time 3/4 \clef bass
      r8 |
      <e, e>4. e,8 gs, b, | e2 r8 gs, | b,2 b,4 | e,8 <gs b> <e gs> <gs b> <fs a> <b, fs> |
      <e, e>4. e,8 gs, b, | e2 r8 gs, | b,2 b,4 | <e, b,>2 r4 |
      <as, fs>4. q8 <a, fs> q | <gs, e>8. <fs, e>16 <e, b, e>4. <gs b>8 | <a cs'>4. <gs b>8 <e gs> <gs, e> | <b, fs>2 r4 |
      <as, fs>4. q8 <a, fs> q | <gs, e>8. <fs, e>16 <e, b, e>4 r8 <gs b> | <gs e'>4 <gs b>8 <e gs> <fs a>8. <b, fs>16 | <e, b, gs>2 s8 \bar "|."
    }
  >>
  \layout { }
  \midi { \tempo 4 = 58 }
}
