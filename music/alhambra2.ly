\include "page.ily"
\paper { system-count = 4 }
\header {
  title = "Recuerdos de la Alhambra"
  film = "Heard in When Marnie Was There"
  composer = "Francisco Tárrega, 1899"
  mood = "Brighter, second part"
  folio = "4"
}
\score {
  \new PianoStaff <<
    \new Staff = "up" \absolute {
      \key a \major \time 3/4 \clef treble
      e''2( d''4 | cs''2 d''4 | e''2.~ | e''2.) |
      fs''2.( | d'''2 fs''4 | fs''8 \tuplet 3/2 { fs''16 gs'' fs'' } e''2~ | e''2.) |
      a''2.( | gs''2 ds''4 | fs''4 e''2~ | e''2.) |
      d''2.( | cs''2 b'4 | b'8 \tuplet 3/2 { b'16 cs'' b' } a'2) |
      a'2.( | b'4 c'' d'' | e''2.) | e''2.( | d''4 cs'' b' | <cs' e' a'>2.~ | q2.) \bar "|."
    }
    \new Staff = "down" \absolute {
      \key a \major \time 3/4 \clef bass
      a,8 e a cs' a e | a, e a cs' a e | a, e a cs' a e | a, e a cs' a e |
      d a d' fs' d' a | d a d' fs' d' a | a, e a cs' a e | a, e a cs' a e |
      fs, cs fs a fs cs | gs, ds gs bs gs ds | cs gs cs' e' cs' gs | cs gs cs' e' cs' gs |
      b, f b d' b f | e a cs' e' d' gs | a, e a cs' a e |
      f, c f a f c | f, c f a f c | a, e a cs' a e | e, b, e gs b gs | e, b, e gs b gs | a, e a cs' a e | <a, e a>2. \bar "|."
    }
  >>
  \layout { }
  \midi { \tempo 4 = 88 }
}
