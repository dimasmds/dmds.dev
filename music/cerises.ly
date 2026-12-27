\include "page.ily"
\paper { system-count = 4 }
\header {
  title = "Le Temps des cerises"
  film = "Heard in Porco Rosso"
  composer = "Antoine Renard, 1868"
  mood = "Gently swaying"
  folio = "2"
}
\score {
  \new PianoStaff <<
    \new Staff = "up" \absolute {
      \key f \major \time 6/8 \clef treble
      r4 c'8( f' f' f' | f'4) f'8( g' g' g' | g' g' g' a' a' a' | <f' a'>4) a'8( bf' bf' bf' |
      bf'8) r a'( a' a' bf' | <f' a'>4. <e' g'> | f'8) r f'( bf' bf' bf' | <d' bf'>4) bf'8( bf' d'' bf' |
      bf'8 a' a' a' a' a' | <a' c''>4 a'8 a' g' f' | <e' g'>2.~ | q8) r c'( f' f' f' |
      f'4) f'8( g' g' g' | g' g' g' a' a' a' | <a' c''>4 a'8 a' g' f' | <a f'>2.) \bar "|."
    }
    \new Staff = "down" \absolute {
      \key f \major \time 6/8 \clef bass
      r4. f8 c' a | f8 c' a c bf g | c bf g f c' a | f c' a bf, bf f |
      bf, bf f f c' a | c c' a c bf g | f c' a bf, bf f | bf, bf f g, bf d |
      f, c a f c' a | f c' a g, f b | c g e c bf g | c bf g f c' a |
      f c' a c bf g | c bf g f c' a | c c' a c bf g | f, c a f4. \bar "|."
    }
  >>
  \layout { }
  \midi { \tempo 4. = 52 }
}
