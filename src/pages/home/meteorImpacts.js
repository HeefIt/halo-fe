const effects = {
  confetti: { count: 24, duration: 1.28, accent: '#648ccf', colors: ['#547dc7', '#d56d9e', '#c58a35', '#8e6aca', '#4aa893'] },
  hearts: { count: 17, duration: 1.35, accent: '#d875a4', colors: ['#c9558d', '#e183aa', '#b6679b', '#ec9ab5'] },
  candy: { count: 16, duration: 1.32, accent: '#c98157', colors: ['#d77398', '#8768c0', '#d48d38', '#58a999'] },
  stars: { count: 19, duration: 0.93, accent: '#b98a39', colors: ['#bd8835', '#d6ad57', '#a97139', '#7f9fd2'] },
  bubbles: { count: 13, duration: 1.25, accent: '#589fa4', colors: ['#4e9baa', '#9c7ac7', '#5987cb', '#b66c9b'] }
}

export function between(min, max) {
  return min + Math.random() * (max - min)
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max))
}

export function placeImpactPoints({ width, targets }) {
  const areas = Object.fromEntries(targets.map(target => [target.name, target]))
  const { poem, calendar, solar } = areas
  if (!poem || !calendar || !solar) return []

  const narrow = width < 681
  const edge = narrow ? 15 : 23
  const calendarRight = calendar.x + calendar.width
  const calendarBottom = calendar.y + calendar.height
  const gapX = narrow ? width * 0.55 : (calendarRight + solar.x) / 2
  const gapY = narrow ? (calendarBottom + solar.y) / 2 : Math.min(calendar.y, solar.y) + calendar.height * 0.52

  return [
    { kind: 'confetti', x: poem.x - edge, y: poem.y + poem.height * 0.74 },
    { kind: 'hearts', x: poem.x + poem.width + edge, y: poem.y + poem.height * 0.29 },
    { kind: 'candy', x: calendar.x - edge, y: calendar.y + calendar.height * 0.39 },
    { kind: 'stars', x: gapX, y: gapY },
    { kind: 'bubbles', x: solar.x + solar.width + edge, y: solar.y + solar.height * 0.36 }
  ].map(point => ({
    ...point,
    x: clamp(point.x, 11, width - 11),
    radius: narrow ? 15 : 13
  }))
}

export function crossesImpactPoint(from, to, point) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const lengthSquared = dx * dx + dy * dy
  const progress = lengthSquared
    ? clamp(((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared, 0, 1)
    : 0
  const x = from.x + dx * progress - point.x
  const y = from.y + dy * progress - point.y
  return x * x + y * y <= point.radius * point.radius
}

export function createImpactBurst(point, scene, activeCount, reducedMotion, now) {
  const { width, height } = scene
  const { count, duration, accent, colors } = effects[point.kind]
  const burst = { ...point, accent, expiresAt: now + (reducedMotion ? 0.48 : duration), particles: [] }
  if (reducedMotion) return burst

  const narrow = width < 681
  const span = narrow ? 92 : 154
  const inward = clamp(point.x, span, width - span) - point.x
  const particleCount = Math.max(5, Math.round(count * (narrow ? 0.6 : 1)) - activeCount * 3)
  const constrainX = offset => clamp(point.x + offset, 8, width - 8) - point.x
  const constrainY = offset => clamp(point.y + offset, 74, height - 8) - point.y

  burst.particles = Array.from({ length: particleCount }, (_, index) => {
    let dx = between(-span, span) + inward * 0.78
    let dy = between(32, 102)
    let lift = between(-86, -34)
    if (point.kind === 'stars') {
      const angle = (index + between(0, 1)) * 2 * Math.PI / particleCount
      const distance = between(span * 0.34, span * 0.79)
      dx = Math.cos(angle) * distance + inward * 0.55
      dy = Math.sin(angle) * distance
      lift = dy * 0.52
    } else if (point.kind === 'bubbles') {
      dx *= 0.72
      dy = between(-134, -64)
      lift = dy * 0.34
    }

    return {
      x: constrainX(dx),
      y: constrainY(dy),
      lift: constrainY(lift),
      size: between(0.7, 1.4),
      turn: between(-245, 245),
      color: colors[index % colors.length],
      duration: duration * between(0.72, 0.9),
      delay: between(0, duration * 0.09)
    }
  })

  return burst
}
