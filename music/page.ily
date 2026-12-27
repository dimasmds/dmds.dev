\version "2.25.12"
\language "english"
#(ly:set-option 'point-and-click '(note-event))
#(set-default-paper-size '(cons (* 212 mm) (* 297 mm)))
\include "event-listener.ly"

\paper {
  top-margin = 15\mm
  bottom-margin = 13\mm
  left-margin = 14\mm
  right-margin = 14\mm
  indent = 0
  ragged-last-bottom = ##f
  ragged-bottom = ##f
  print-page-number = ##f
  markup-system-spacing.basic-distance = #15
  markup-system-spacing.padding = #2.5
  system-system-spacing.basic-distance = #17
  property-defaults.fonts.serif = "Liberation Serif"
  bookTitleMarkup = \markup \column {
    \fill-line { \fontsize #5 \fromproperty #'header:title }
    \vspace #0.25
    \fill-line { \fontsize #0.5 \italic \fromproperty #'header:film }
    \vspace #0.7
    \fill-line { \fromproperty #'header:mood \fromproperty #'header:composer }
  }
  scoreTitleMarkup = ##f
  oddFooterMarkup = \markup \fill-line { \fontsize #-1 \fromproperty #'header:folio }
  evenFooterMarkup = \oddFooterMarkup
}
\header { tagline = ##f }
#(set-global-staff-size 21.5)
\layout {
  \context { \Score \omit BarNumber }
  \context { \PianoStaff \override StaffGrouper.staff-staff-spacing.basic-distance = #10 }
}
