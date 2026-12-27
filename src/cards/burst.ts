const PAPER = ['#e2704a', '#e8a13a', '#62a86c', '#4f8fe6', '#a585ee', '#d768a8']

/** Something to celebrate: paper, or coffee beans. */
export function burst(layer: HTMLElement, x: number, y: number, beans: boolean) {
  const wide = innerWidth
  for (let i = 0; i < 26; i++) {
    const bit = document.createElement('i')
    bit.className = beans ? 'bean' : 'paper-bit'
    if (!beans) bit.style.background = PAPER[i % PAPER.length]
    layer.append(bit)
    // Towards the middle of the screen and up, then down.
    const away = (x > wide / 2 ? -1 : 1) * (Math.random() * 0.85 - 0.2) * Math.min(420, wide * 0.7)
    const up = 90 + Math.random() * 190
    const turn = (Math.random() - 0.5) * 900
    bit.animate(
      [
        { translate: `${x}px ${y}px`, rotate: '0deg', scale: 0.4, easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' },
        { translate: `${x + away * 0.6}px ${y - up}px`, rotate: `${turn * 0.5}deg`, scale: 1, offset: 0.35, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
        { translate: `${x + away}px ${y + innerHeight * 0.7}px`, rotate: `${turn}deg`, scale: 1 },
      ],
      { duration: 1500 + Math.random() * 900, delay: Math.random() * 120, fill: 'backwards' },
    ).onfinish = () => bit.remove()
  }
}
