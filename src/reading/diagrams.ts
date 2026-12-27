import mermaid from 'mermaid'

let drawn = 0
let before: Promise<unknown> = Promise.resolve()

/** One after the other: mermaid has only one set of colours at a time. */
export function draw(source: HTMLElement) {
  const mine = before.then(async () => {
    await document.fonts.ready
    const style = getComputedStyle(source.parentElement!) // the source is written like code
    const colour = (name: string) => style.getPropertyValue(name).trim()
    const [back, raised, edge, ink, soft] = ['--back', '--raised', '--edge', '--ink', '--soft'].map(colour)
    mermaid.initialize({
      startOnLoad: false,
      theme: 'base',
      themeVariables: {
        fontFamily: style.fontFamily, fontSize: '15px', background: back, mainBkg: raised, primaryColor: raised, primaryTextColor: ink, primaryBorderColor: soft,
        secondaryColor: back, secondaryTextColor: ink, tertiaryColor: back, tertiaryTextColor: ink, lineColor: soft, textColor: ink, edgeLabelBackground: back, clusterBkg: back, clusterBorder: edge,
      },
    })
    const { svg } = await mermaid.render(`diagram-${++drawn}`, source.textContent ?? '')
    const figure = document.createElement('figure')
    figure.className = 'diagram'
    figure.innerHTML = svg
    source.replaceWith(figure)
  })
  before = mine.catch(() => {})
  return mine
}
