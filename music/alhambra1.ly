\include "page.ily"
\paper { system-count = 4 }
\header {
  title = "Recuerdos de la Alhambra"
  film = "Heard in When Marnie Was There"
  composer = "Francisco Tárrega, 1899"
  mood = "Flowing, first part"
  folio = "3"
}
\score {
  \new PianoStaff <<
    \new Staff = "up" \absolute {
      \key a \minor \time 3/4 \clef treble
      e''2( d''4 | c''2 d''4 | e''2.~ | e''2) f''4( |
      g''2 f''4 | e''2 f''4 | g''2.~ | g''2.) |
      c'''2( b''4 | a''2 b''4 | a''8 \tuplet 3/2 { a''16 b'' a'' } gs''2~ | gs''2.) |
      bf''2( a''4 | g''2 a''4 | g''8 \tuplet 3/2 { g''16 a'' g'' } f''2~ | f''2.) |
      e''2( d''4 | c''2 d''4 | c''8 \tuplet 3/2 { c''16 d'' c'' } b'2~ | b'2.) \bar "||"
    }
    \new Staff = "down" \absolute {
      \key a \minor \time 3/4 \clef bass
      a,8 e a c' a e | a, e a c' a e | a, e a c' a e | a, e a c' g g, |
      c g c' e' c' g | c g c' e' c' g | c g c' e' c' g | c g c' e' c' g |
      f, c f a c' a | f, c f a c' a | e, b, e gs b gs | e, b, e gs b gs |
      e g bf cs' bf g | e g bf cs' bf g | d a d' f' d' a | d a d' f' d' a |
      e a c' e' c' a | e a c' e' c' a | e, b, e gs b gs | e, b, e gs b4 \bar "||"
    }
  >>
  \layout { }
  \midi { \tempo 4 = 88 }
}
