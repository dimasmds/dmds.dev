\include "page.ily"
\paper { system-count = 5 }
\header {
  title = "Wedding March"
  film = "Heard in My Neighbors the Yamadas"
  composer = "Felix Mendelssohn, 1842"
  mood = "Bright and proud"
  folio = "7"
}
\score {
  \new PianoStaff <<
    \new Staff = "up" \absolute {
      \key c \major \time 4/4 \clef treble
      <c'' e''>4 \tuplet 3/2 { e''8 e'' e'' } <c'' e''>4 \tuplet 3/2 { e''8 e'' e'' } | <e'' g''>4 \tuplet 3/2 { g''8 g'' g'' } <e'' g''>4 r |
      <c' e' fs' c''>2 <b ds' fs' b'>4. q8 | <b ds' fs' a'>4( <b e' g'>) <a d' f'>-. <a d'>-. | <g c'>2 <g d'>4 g8. d'16 | <g e'>4 r r8 c'-. e'-. g'-. |
      <c' e' fs' c''>2 <b ds' fs' b'>4. q8 | <b ds' fs' a'>4( <b e' g'>) <a d' f'>-. <a d'>-. | <g c'>2 <c' e'>4 <b d'>8. e'16 | <g b d'>2 <g c'>4 r |
      <e' g' c''>2 q4. q8 | <g' c'' e''>4( <f' b' d''>) <d' f' b'>-. <b f' g'>-. | <c' e' g'>4. <e' g' c''>8 q4. <g' c'' e''>8 | q4( <f' b' d''>) <d' f' b'>-. <b f' g'>-. |
      <c' e' g'>4. <g' c'' e''>8 q4. <c'' e'' g''>8 | <a' c'' e'' g''>2 <a' d'' f''>4 <a' c'' e''> | <a' c'' d''>4 <a' cs''>8. e''16 <a' d''>4 <d' a'>8. c''16 | <d' g' b'>4 <g' g''> <a' a''> <b' b''> |
      <c' e' fs' c''>2 <b ds' fs' b'>4. q8 | <b ds' fs' a'>4( <b e' g'>) <a d' f'>-. <a d'>-. | <g c'>2 <g d'>4 g8. d'16 | <g e'>4 r r8 c'-. e'-. g'-. |
      <c' e' fs' c''>2 <b ds' fs' b'>4. q8 | <b ds' fs' a'>4( <b e' g'>) <a d' f'>-. <a d'>-. | <g c'>2 <c' e'>4 <b d'>8. e'16 | <g b d'>2 <g c' e' c''> \bar "|."
    }
    \new Staff = "down" \absolute {
      \key c \major \time 4/4 \clef bass
      c4 \tuplet 3/2 { c8 c c } c4 \tuplet 3/2 { c8 c c } | <c g>4 \tuplet 3/2 { q8 q q } q4 r |
      <a, a>2 <b, a>4. q8 | <b, a>4 <e b> <d a>-. q-. | <g, e>2 <g, f>4 q | <c g>4 c8-. e-. g-. c-. e-. g-. |
      <a, a>2 <b, a>4. q8 | <b, a>4 <e b> <d a>-. q-. | <g, e>2 <g, e>4 <g, f> | <g, f>2 <c e>4 r |
      <c g>2 q4. q8 | <c g>4 <g, g> q-. q-. | <c g>4. q8 q4. q8 | q4 <g, g> q-. q-. |
      <c g>4. q8 q4. <e c'>8 | <a, a>2 <d a>4 <a, a> | <d fs>4 <a, g> <d fs> q | <g, g>4 g a b |
      <a, a>2 <b, a>4. q8 | <b, a>4 <e b> <d a>-. q-. | <g, e>2 <g, f>4 q | <c g>4 c8-. e-. g-. c-. e-. g-. |
      <a, a>2 <b, a>4. q8 | <b, a>4 <e b> <d a>-. q-. | <g, e>2 <g, e>4 <g, f> | <g, f>2 <c, c> \bar "|."
    }
  >>
  \layout { }
  \midi { \tempo 4 = 126 }
}
