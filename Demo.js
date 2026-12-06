.pragma library

// Update Party: the demo itself, as pure functions of time.
//
// Everything on screen is worked out from t (seconds since the music
// started), so a frame can be drawn at any moment, skipped to, or rendered
// one by one for a video. The music is 128 BPM and every section starts on
// a beat (tools/music.py writes the same plan):
//
//   beats  0-4   the update finishes in a terminal line
//   beats  4-12  every commit of the release flies in and builds the mark
//   beat  12     drop: the mark bursts, the version lands
//   beats 16-24  four headlines of the release, two beats each
//   beats 24-31  greetz: the people who shipped it fly out of the screen
//   beat  31     last chord: everything snaps back into the mark
//   beats 32-34  fade out to the desktop
//
// draw() paints the particles, stars and rings on a 2D canvas; texts()
// says where each line of type is, for the QML Text items laid over it.

var BPM = 128
var BEAT = 60 / BPM
var LENGTH = 34.2 * BEAT          // seconds until the overlay is gone

// The Omarchy mark, 15 x 15.
var MARK = [
  "###############",
  "#......#......#",
  "#.######...##.#",
  "#.#.........#.#",
  "#.#.........#.#",
  "#.#.........#.#",
  "#.#.........#.#",
  "###.........#.#",
  "#.#.........#.#",
  "#.#.........#.#",
  "#.#.........#.#",
  "#.#.........#.#",
  "#.###########.#",
  "#......#......#",
  "########.######"
]

var MAX_PARTICLES = 1600
var SUB = 4                       // each cell of the mark holds SUB x SUB spots

function clamp(x, a, b) { return x < a ? a : x > b ? b : x }
function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) }
function easeOut(x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3) }
function easeOutBack(x) { x = clamp(x, 0, 1); var c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2) }
function beat(t) { return t / BEAT }
function sec(b) { return b * BEAT }

// A small seeded random, so every run (and every video frame) agrees.
function rand(seed) {
  var s = seed >>> 0
  return function () {
    s = (s + 0x6D2B79F5) >>> 0
    var r = Math.imul(s ^ (s >>> 15), 1 | s)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

// The spots of the mark, centred on 0,0 with the mark 1 unit wide.
function markSpots() {
  var spots = []
  for (var y = 0; y < 15; y++)
    for (var x = 0; x < 15; x++) {
      if (MARK[y].charAt(x) !== "#") continue
      for (var j = 0; j < SUB; j++)
        for (var i = 0; i < SUB; i++)
          spots.push({ x: (x + (i + 0.5) / SUB) / 15 - 0.5, y: (y + (j + 0.5) / SUB) / 15 - 0.5 })
    }
  return spots
}

function particleCount(commits) {
  var n = Number(commits)
  if (!isFinite(n) || n <= 0) return 900
  return clamp(Math.round(n), 120, MAX_PARTICLES)
}

// Lays out the flight of every particle. Called once per party.
function layout(data) {
  var spots = markSpots()
  var n = particleCount(data && data.commits)
  var r = rand(4600 + n)
  // Shuffle the spots so the mark fills in evenly, then give each particle one.
  var order = spots.map(function (s, i) { return i })
  for (var i = order.length - 1; i > 0; i--) { var k = Math.floor(r() * (i + 1)); var tmp = order[i]; order[i] = order[k]; order[k] = tmp }
  var parts = []
  for (var p = 0; p < n; p++) {
    var spot = spots[order[p % spots.length]]
    var jitter = p >= spots.length ? 0.012 : 0
    var a = r() * Math.PI * 2
    var arrive = 4.4 + 6.9 * Math.pow(p / n, 0.85) + r() * 0.5      // beats
    parts.push({
      tx: spot.x + (r() - 0.5) * jitter, ty: spot.y + (r() - 0.5) * jitter,
      sx: Math.cos(a) * 1.25, sy: Math.sin(a) * 0.8,                   // start just off screen
      swirl: (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.35),
      arrive: arrive, fly: Math.min(1.6 + r() * 1.4, arrive - 4.1),     // beats in the air, none before beat 4
      hue: Math.floor(r() * 6), tw: r() * 6.28, size: 0.7 + r() * 0.6,
      // where it goes in the greetz, on a ring round the mark
      ra: r() * Math.PI * 2, rr: 0.62 + r() * 0.5
    })
  }
  var stars = []
  for (var s = 0; s < 260; s++) stars.push({ x: r() * 2 - 1, y: r() * 2 - 1, z: r(), hue: Math.floor(r() * 6) })
  return { parts: parts, stars: stars, spots: spots.length }
}

// ------------------------------------------------------------------ position

// Where particle p is at beat b, in mark units (before the camera).
function particleAt(p, b) {
  var start = p.arrive - p.fly
  var x, y, landed = 0
  if (b <= start) return null
  if (b < p.arrive) {
    var u = easeOut((b - start) / p.fly)
    var mx = (p.sx + p.tx) / 2 - p.sy * p.swirl, my = (p.sy + p.ty) / 2 + p.sx * p.swirl
    x = (1 - u) * (1 - u) * p.sx + 2 * (1 - u) * u * mx + u * u * p.tx
    y = (1 - u) * (1 - u) * p.sy + 2 * (1 - u) * u * my + u * u * p.ty
  } else {
    x = p.tx; y = p.ty; landed = 1
  }
  // The drop on beat 12 throws the mark out into a ring round the version,
  // and it gathers back into the mark as the headlines start.
  if (b >= 12 && b < 17) {
    var ang0 = Math.atan2(p.ty, p.tx) + p.tw * 0.04
    var rad = 0.62 + p.size * 0.16 + 0.05 * Math.sin(p.tw * 3)
    var spin = (b - 12) * 0.22
    var rx = Math.cos(ang0 + spin) * rad * 1.15, ry = Math.sin(ang0 + spin) * rad * 0.82
    var g0 = easeOut((b - 12) / 0.45) * (1 - smooth((b - 15.6) / 1.2))
    x += (rx - x) * g0
    y += (ry - y) * g0
  }
  // In the greetz, a third of the particles leave the mark for a ring round it.
  if (b >= 24 && b < 31.2 && p.hue < 2) {
    var g = smooth((b - 24) / 1.5) * (1 - smooth((b - 30.4) / 0.8))
    var ang = p.ra + (b - 24) * 0.35 * (p.hue ? 1 : -1)
    x += (Math.cos(ang) * p.rr * 0.78 - x) * g
    y += (Math.sin(ang) * p.rr * 0.78 - y) * g
  }
  return { x: x, y: y, landed: landed }
}

// The camera: how big the mark is and how it turns, per beat.
function camera(b, W, H) {
  var base = Math.min(W, H) * 0.42
  var zoom = 1 + 0.08 * smooth((b - 4) / 8)
  if (b >= 12) zoom *= 1 + 0.12 * Math.exp(-(b - 12) * 3)
  var lift = 0
  if (b >= 15.5 && b < 24.5) {
    var h = smooth((b - 15.5) / 1.0) * (1 - smooth((b - 23.6) / 0.9))
    zoom *= 1 - 0.5 * h                 // small, above the headlines
    lift = -0.17 * H * h
  }
  if (b >= 24 && b < 31.5) {
    var g = smooth((b - 24) / 0.8) * (1 - smooth((b - 30.4) / 0.8))
    zoom *= 1 - 0.55 * g                // small, above the names
    lift = -0.31 * H * g
  }
  // A turn round the vertical axis while the headlines run, one full turn.
  // While the headlines run the mark stays square to the screen, so it reads,
  // and gives a small nod at each new headline.
  var turn = 0
  if (b >= 16 && b < 24) zoom *= 1 + 0.06 * Math.exp(-((b - 16) % 2) * 4)
  return { cx: W / 2, cy: H / 2 + lift, s: base * zoom, turn: turn }
}

function project(x, y, cam) {
  var c = Math.cos(cam.turn), s = Math.sin(cam.turn)
  var z = x * s
  var px = x * c
  var depth = 1 / (1 + z * 0.9)
  return { x: cam.cx + px * cam.s * depth, y: cam.cy + y * cam.s * depth, d: depth, front: c >= 0 ? 1 : 0.55 }
}

// ------------------------------------------------------------------ colours

// A colour on the loop through the six hues, u in turns.
function sweep(hues, u) {
  u = ((u % 1) + 1) % 1 * hues.length
  var i = Math.floor(u), f = u - i, a = hues[i], c = hues[(i + 1) % hues.length]
  return { r: a.r + (c.r - a.r) * f, g: a.g + (c.g - a.g) * f, b: a.b + (c.b - a.b) * f }
}

function isLight(c) { return c && (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) > 0.5 }

function rgba(c, a) {
  return "rgba(" + Math.round(c.r * 255) + "," + Math.round(c.g * 255) + "," + Math.round(c.b * 255) + "," + clamp(a, 0, 1).toFixed(3) + ")"
}

// ------------------------------------------------------------------ draw

// Paints one frame. S = { W, H, pal: { bg, fg, accent, hues: [6 colours] }, L: layout() }.
function draw(ctx, t, S) {
  var W = S.W, H = S.H, b = beat(t), pal = S.pal
  ctx.globalCompositeOperation = "source-over"
  ctx.clearRect(0, 0, W, H)

  // Backdrop: the theme's background, fading in over the first half beat.
  var cover = smooth(b / 0.5) * (1 - smooth((b - 32.4) / 1.6))
  ctx.fillStyle = rgba(pal.bg, 0.94 * cover)
  ctx.fillRect(0, 0, W, H)
  if (cover <= 0.001) return

  var cam = camera(b, W, H)
  // Light adds up to white on a light theme, so there the colours are laid on.
  var light = isLight(pal.bg)
  ctx.globalCompositeOperation = light ? "source-over" : "lighter"

  // Stars: slow drift, warp forward from the drop, fast in the greetz.
  var speed = b < 12 ? 0.05 : b < 24 ? 0.5 : b < 31 ? 0.9 : 0.25
  var travel = 0.05 * b + (b > 12 ? 0.45 * (b - 12) : 0) + (b > 24 ? 0.4 * (b - 24) : 0) - (b > 31 ? 0.3 * (b - 31) : 0)
  var reach = Math.max(W, H) * 0.7
  for (var i = 0; i < S.L.stars.length; i++) {
    var st = S.L.stars[i]
    var z = 1 - ((st.z + travel * 0.25) % 1)
    var z2 = Math.min(1, z + 0.02 * speed)
    var x1 = W / 2 + st.x / z * reach * 0.18, y1 = H / 2 + st.y / z * reach * 0.18
    var x2 = W / 2 + st.x / z2 * reach * 0.18, y2 = H / 2 + st.y / z2 * reach * 0.18
    var a = (1 - z) * 0.55 * cover
    ctx.strokeStyle = rgba(pal.hues[st.hue], a)
    ctx.lineWidth = Math.max(0.6, (1 - z) * 1.8)
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x1, y1); ctx.stroke()
  }

  // The mark's ghost: a faint outline from the start, so the eye knows what is coming.
  var ghost = smooth((b - 3.8) / 1.2) * (1 - smooth((b - 11) / 1.5))   // after the terminal line has gone
  if (ghost > 0) {
    ctx.fillStyle = rgba(pal.fg, 0.05 * ghost * cover)
    for (var gy = 0; gy < 15; gy++) for (var gx = 0; gx < 15; gx++) {
      if (MARK[gy].charAt(gx) !== "#") continue
      var q = project(gx / 15 - 0.5, gy / 15 - 0.5, cam)
      ctx.fillRect(q.x + 1, q.y + 1, cam.s / 15 - 2, cam.s / 15 - 2)
    }
  }

  // Particles.
  var dot = Math.max(1.2, cam.s / 15 / SUB * 0.62)
  var shine = 1 + (b >= 12 ? 1.4 * Math.exp(-(b - 12) * 3) : 0) + (b >= 31 ? 1.6 * Math.exp(-(b - 31) * 3) : 0)
  for (var k = 0; k < S.L.parts.length; k++) {
    var p = S.L.parts[k]
    var at = particleAt(p, b)
    if (!at) continue
    var pr = project(at.x, at.y, cam)
    var col = sweep(pal.hues, Math.atan2(p.ty, p.tx) / (Math.PI * 2) + 0.5 + b * 0.04 + (at.landed ? 0 : p.hue / 12))
    var tw = 0.75 + 0.25 * Math.sin(b * 3.1 + p.tw)
    var dim = b >= 24 && b < 31 && p.hue >= 2 ? 1 - 0.45 * smooth((b - 24) / 1) * (1 - smooth((b - 30.4) / 0.6)) : 1
    var alpha = (at.landed ? 0.85 * tw : 0.95) * pr.front * cover * dim
    var size = dot * p.size * pr.d
    if (!at.landed) {
      // A short trail behind a particle still in the air.
      for (var tr = 1; tr <= 3; tr++) {
        var back = particleAt(p, b - tr * 0.06)
        if (!back) break
        var bp = project(back.x, back.y, cam)
        ctx.fillStyle = rgba(col, alpha * 0.25 / tr)
        ctx.fillRect(bp.x - size / 2, bp.y - size / 2, size, size)
      }
    }
    ctx.fillStyle = rgba(col, alpha * (light ? 0.08 : 0.16) * shine)
    ctx.fillRect(pr.x - size * 1.8, pr.y - size * 1.8, size * 3.6, size * 3.6)
    ctx.fillStyle = rgba(col, alpha)
    ctx.fillRect(pr.x - size / 2, pr.y - size / 2, size, size)
  }

  // Shock rings on the drop and on the last chord.
  ctx.globalCompositeOperation = light ? "source-over" : "lighter"
  ring(ctx, b - 12, cam, pal.accent, cover, W)
  ring(ctx, b - 12.5, cam, pal.hues[4], cover * 0.6, W)
  ring(ctx, b - 31, cam, pal.accent, cover, W)

  // Flash on the drop and the last chord.
  var flash = (b >= 12 ? Math.exp(-(b - 12) * 6) : 0) + (b >= 31 ? 0.8 * Math.exp(-(b - 31) * 6) : 0)
  if (flash > 0.01) {
    ctx.globalCompositeOperation = "source-over"
    ctx.fillStyle = rgba(pal.accent, (light ? 0.12 : 0.18) * flash * cover)
    ctx.fillRect(0, 0, W, H)
  }
  ctx.globalCompositeOperation = "source-over"
}

function ring(ctx, d, cam, col, cover, W) {
  if (d < 0 || d > 2.5) return
  var r = cam.s * (0.3 + d * 0.9)
  ctx.strokeStyle = rgba(col, 0.7 * Math.exp(-d * 1.6) * cover)
  ctx.lineWidth = Math.max(1, cam.s * 0.02 * Math.exp(-d))
  ctx.beginPath(); ctx.arc(cam.cx, cam.cy, r, 0, Math.PI * 2); ctx.stroke()
}

// ------------------------------------------------------------------ type

// How many commits have landed by beat b, for the counter.
function landedCommits(b, commits) {
  var n = Number(commits)
  if (!isFinite(n) || n <= 0) return 0
  var u = clamp((b - 4.6) / 7.2, 0, 1)
  return Math.round(n * Math.pow(u, 1.12))
}

function typed(text, b, from, to) {
  var u = clamp((b - from) / (to - from), 0, 1)
  return text.slice(0, Math.round(text.length * u))
}

// Every line of type at time t. Each entry: { text, x, y (0-1 of the screen,
// the line's centre), size (of the screen's height), alpha, color (a
// palette key), dx, dy (pixels at 1080p, for slides), mono, spacing, bold }.
// QML lays a Text item over each slot; slots that are absent are hidden.
//
// The party reads as five chapters, named along the bottom so it is always
// clear what is on screen: the update, every commit, the release, its
// headlines, and the people who made it.
var CHAPTERS = [
  { key: "update", from: 0, to: 4 },
  { key: "commits", from: 4, to: 12 },
  { key: "release", from: 12, to: 16 },
  { key: "news", from: 16, to: 24 },
  { key: "people", from: 24, to: 31 }
]
function chapterAt(b) {
  for (var i = CHAPTERS.length - 1; i >= 0; i--) if (b >= CHAPTERS[i].from) return b < 31 ? i : -1
  return 0
}

function texts(t, data, strings) {
  var b = beat(t), out = {}
  var v = data.version || ""
  var short = shortVersion(v)
  var cover = 1 - smooth((b - 32.4) / 1.6)

  // Where we are: five chapter names along the bottom, the current one lit.
  var strip = smooth((b - 0.6) / 0.6) * (1 - smooth((b - 30.6) / 0.6))
  if (strip > 0) {
    var cur = chapterAt(b)
    for (var c = 0; c < CHAPTERS.length; c++) {
      var on = c === cur
      out["chap" + c] = { text: strings.chapter ? strings.chapter(CHAPTERS[c].key, short) : CHAPTERS[c].key, x: 0.5 + (c - 2) * 0.13, y: 0.955, size: 0.019,
                          alpha: strip * (on ? 1 : 0.32), color: on ? "accent" : "fg", mono: true, spacing: 2, bold: on }
    }
  }

  // 1. The update: the terminal line, big and alone.
  if (b < 4.4) {
    var fade = 1 - smooth((b - 3.6) / 0.6)
    var cmd = "$ omarchy update"
    out.cmd = { text: typed(cmd, b, 0.25, 1.4) + (b < 1.7 && Math.floor(b * 4) % 2 === 0 ? "▌" : ""), x: 0.5, y: 0.44, size: 0.052, alpha: fade, color: "fg", mono: true }
    if (b >= 1.9) {
      var line = (data.previous ? shortVersion(data.previous) + "  →  " : "") + short
      out.done = { text: "✓  " + line, x: 0.5, y: 0.555, size: 0.052, alpha: smooth((b - 1.9) / 0.3) * fade, color: "accent", mono: true, bold: true, dy: 18 * (1 - easeOut((b - 1.9) / 0.4)) }
    }
  }

  // 2. Every commit: the count climbs under the mark as they land.
  if (b >= 4.4 && b < 12 && data.commits > 0) {
    var a = smooth((b - 4.4) / 0.6) * (1 - smooth((b - 11.6) / 0.4))
    out.counter = { text: strings.commits(landedCommits(b, data.commits)), x: 0.5, y: 0.88, size: 0.042, alpha: a, color: "fg", mono: true, bold: true, spacing: 2 }
  }

  // 3. The release: the version lands on the drop.
  if (b >= 12 && b < 16.2) {
    var u = (b - 12) / 0.35
    var out1 = 1 - smooth((b - 15.4) / 0.7)
    var sc = 1 + 0.18 * (1 - easeOutBack(u))
    out.version = { text: short, x: 0.5, y: 0.5, size: 0.30 * sc, alpha: smooth(u * 2) * out1, color: "fg", bold: true }
    var shake = Math.exp(-(b - 12) * 4)
    out.ghostA = { text: short, x: 0.5, y: 0.5, size: 0.30 * sc, alpha: 0.6 * shake * out1, color: "hue0", bold: true, dx: -14 * shake }
    out.ghostB = { text: short, x: 0.5, y: 0.5, size: 0.30 * sc, alpha: 0.6 * shake * out1, color: "hue4", bold: true, dx: 14 * shake }
    out.word = { text: "OMARCHY", x: 0.5, y: 0.7, size: 0.036, alpha: smooth((b - 12.6) / 0.5) * out1, color: "accent", spacing: 22, bold: true }
  }

  // 4. The headlines: one at a time, two beats each, under the mark.
  var heads = (data.highlights || []).slice(0, 4)
  for (var i = 0; i < heads.length; i++) {
    var s = 16 + i * 2, e = s + 2
    if (b < s - 0.05 || b >= e) continue
    var inU = easeOut((b - s) / 0.35), outU = smooth((b - (e - 0.28)) / 0.28)
    var ha = smooth((b - s) / 0.2) * (1 - outU)
    out.head = { text: heads[i], x: 0.5, y: 0.68, size: 0.066, alpha: ha, color: "fg", bold: true, dy: 26 * (1 - inU) - 14 * outU }
    out.index = { text: pad2(i + 1) + "  /  " + pad2(heads.length), x: 0.5, y: 0.59, size: 0.03, alpha: ha, color: "hue" + i, mono: true, bold: true, spacing: 4 }
  }

  // 5. The people: in tidy rows under the mark, busiest first, one after
  // another on the beat.
  var people = data.people || []
  if (b >= 24 && b < 31.2 && people.length) {
    var ga = smooth((b - 24.2) / 0.4) * (1 - smooth((b - 30.6) / 0.5))
    out.greet = { text: "GREETZ", x: 0.5, y: 0.39, size: 0.034, alpha: ga, color: "accent", spacing: 18, bold: true }
    out.greetSub = { text: strings.greetz(data.peopleTotal || people.length, short), x: 0.5, y: 0.432, size: 0.022, alpha: ga * 0.85, color: "fg", mono: true }
    out.names = nameGrid(b, people)
    var total = Math.max(data.peopleTotal || 0, people.length), shown = Math.min(people.length, NAME_SLOTS)
    if (total > shown) out.more = { text: strings.more ? strings.more(total - shown) : "+" + (total - shown), x: 0.5, y: 0.885, size: 0.02, alpha: smooth((b - 29.2) / 0.4) * ga * 0.75, color: "fg", mono: true }
  }

  // The end.
  if (b >= 31) {
    out.outro = { text: strings.outro(short), x: 0.5, y: 0.83, size: 0.046, alpha: smooth((b - 31.3) / 0.5) * cover, color: "fg", mono: true, bold: true, spacing: 3 }
  }
  return out
}

// The people as a grid: five columns, seven rows, filled row by row. The
// first row (the busiest five) is a little bigger.
var NAME_SLOTS = 35
var NAME_COLS = 5
function nameGrid(b, people) {
  var list = []
  var n = Math.min(people.length, NAME_SLOTS)
  for (var j = 0; j < n; j++) {
    var row = Math.floor(j / NAME_COLS), col = j % NAME_COLS
    var inRow = Math.min(NAME_COLS, n - row * NAME_COLS)
    var born = 24.4 + j * 0.13
    var u = clamp((b - born) / 0.35, 0, 1)
    if (u <= 0) continue
    var a = smooth(u) * (1 - smooth((b - 30.5) / 0.5))
    list.push({ text: people[j], x: 0.5 + (col - (inRow - 1) / 2) * 0.155, y: 0.495 + row * 0.054,
                size: row === 0 ? 0.029 : 0.023, alpha: a, color: "hue" + (j % 6), mono: true, bold: row === 0,
                dy: 14 * (1 - easeOut(u)), room: 0.145, slot: j })
  }
  return list
}

function pad2(n) { return n < 10 ? "0" + n : String(n) }

// 4.6.0 -> 4.6, 4.6.1 -> 4.6.1, 4.6.0-rc1 -> 4.6 RC1
function shortVersion(v) {
  var m = String(v || "").match(/^(\d+)\.(\d+)(?:\.(\d+))?(?:-?(rc|beta|alpha)\.?(\d*))?/i)
  if (!m) return String(v || "")
  var s = m[1] + "." + m[2] + (m[3] && m[3] !== "0" ? "." + m[3] : "")
  if (m[4]) s += " " + m[4].toUpperCase() + (m[5] || "")
  return s
}
