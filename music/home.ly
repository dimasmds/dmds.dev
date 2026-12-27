\include "page.ily"
\paper { system-count = 4 }
\header {
  title = "Home, Sweet Home"
  film = "Heard in Grave of the Fireflies"
  composer = "Henry Rowley Bishop, 1823"
  mood = "Slow and simple"
  folio = "5"
}
\score {
  \new PianoStaff <<
    \new Staff = "up" \absolute {
      \key f \major \time 4/4 \clef treble
      \partial 4 f'8.( g'16 |
      <f' a'>4. bf'8 <e' bf'>4. c''8) | <a' c''>4.( a'8 <f' a'>4) <a' c''> | <e' bf'>4.( a'8 <e' bf'>4 <e' g'>) | <f' a'>2. f'8.( g'16 |
      <f' a'>4. bf'8 <e' bf'>4. c''8) | <a' c''>2( <f' a'>4) <a' c''> | <e' bf'>4.( a'8 <e' bf'>4 <e' g'>) | <a f'>2. r4 |
      <f' a' c''>1 | <d' g' bf'>2( <d' g'>) | <c' f'>4 r <c' g'> r | <c' f' a'>2 r4 c''( |
      <a' f''>4. <g' e''>8 <f' d''>4. <e' c''>8) | <a' c''>2( a'4 <a' c''>) | <e' bf'>4.( a'8 <e' bf'>4 <bf e' g'>) | <a c' f'>2. \bar "|."
    }
    \new Staff = "down" \absolute {
      \key f \major \time 4/4 \clef bass
      r4 |
      f,8 c f c g, c g c | f, c f c f, c f c | g, c g c g, c g c | f, c f c f, c f c |
      f, c f c g, c g c | f, c f c f, c f c | g, c g c c, c e c | <f, a,>8 c a, c f,4 r |
      r8 c f a c' a f c | r8 bf, d g bf g d bf, | <c f a>4 r <c e bf> r | <f, f>2 r |
      f8 c' <f a> c' bf, f <bf d'> f | f, c <f a> c f, c <f a> c | c, c <e bf> c c, c g c | f, c a, c f,4 \bar "|."
    }
  >>
  \layout { }
  \midi { \tempo 4 = 84 }
}
