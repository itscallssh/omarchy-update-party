.pragma library

// Update Party: deciding when to party, and cleaning what was fetched.

// Turns what `omarchy-version` prints into a release version.
//   4.6.0-1            -> 4.6.0
//   4.6.0rc1-1         -> 4.6.0-rc1
//   4.6.0.rc1-1        -> 4.6.0-rc1
//   4.6.0.r12.gabc-1   -> 4.6.0   (edge: the release it is built on)
//   dev (abc123), ""   -> ""      (a checkout: nothing to celebrate)
function normalizeVersion(raw) {
  var s = String(raw || "").trim()
  var m = s.match(/^(\d+)\.(\d+)(?:\.(\d+))?(?:[.-]?(rc|beta|alpha)\.?(\d+))?(?:\.r\d+\.g[0-9a-f]+)?(?:-\d+)?$/i)
  if (!m) return ""
  var v = m[1] + "." + m[2] + "." + (m[3] || "0")
  if (m[4]) v += "-" + m[4].toLowerCase() + m[5]
  return v
}

// Orders two normalized versions; a pre-release comes before its release.
function compare(a, b) {
  function parts(v) {
    var m = String(v).match(/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta|rc)(\d+))?$/)
    if (!m) return null
    var stage = { alpha: 0, beta: 1, rc: 2 }
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] ? stage[m[4]] : 3, m[5] ? Number(m[5]) : 0]
  }
  var x = parts(a), y = parts(b)
  if (!x || !y) return 0
  for (var i = 0; i < 5; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1
  return 0
}

// What to do when the shell starts:
//   "remember" - first run: note the version, no party
//   "party"    - the version went up since the last run
//   "none"     - nothing new (or the version could not be read)
function decide(seen, current) {
  if (!current) return "none"
  if (!seen) return "remember"
  return compare(current, seen) > 0 ? "party" : "none"
}

var LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/

function str(v, max) {
  var s = String(v === undefined || v === null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").trim()
  return s.length > max ? s.slice(0, max) : s
}

// Keeps only what the demo can show, and only in shapes it expects.
function clean(raw, version) {
  var d = raw && typeof raw === "object" ? raw : {}
  var out = {
    version: normalizeVersion(d.version) || normalizeVersion(version) || "",
    previous: normalizeVersion(d.previous) ? str(d.previous, 16) : "",
    commits: Math.max(0, Math.min(100000, Math.floor(Number(d.commits) || 0))),
    people: [],
    peopleTotal: Math.max(0, Math.min(100000, Math.floor(Number(d.peopleTotal) || 0))),
    highlights: []
  }
  var people = Array.isArray(d.people) ? d.people : []
  for (var i = 0; i < people.length && out.people.length < 60; i++) {
    var p = String(people[i])
    if (LOGIN.test(p) && out.people.indexOf(p) < 0) out.people.push(p)
  }
  if (out.peopleTotal < out.people.length) out.peopleTotal = out.people.length
  var heads = Array.isArray(d.highlights) ? d.highlights : []
  for (var j = 0; j < heads.length && out.highlights.length < 4; j++) {
    var h = str(heads[j], 60)
    if (h && h.length <= 44) out.highlights.push(h)
  }
  return out
}

// Reads the plugin's state file; anything odd counts as a first run.
function parseState(text) {
  try {
    var s = JSON.parse(text)
    if (s && typeof s === "object" && typeof s.seen === "string" && normalizeVersion(s.seen) === s.seen) return { seen: s.seen }
  } catch (e) {}
  return { seen: "" }
}

// The six colours the demo paints with, from the theme's colors.toml:
// red, yellow, green, cyan, blue, magenta. Missing ones take the accent.
var HUES = ["red", "yellow", "green", "cyan", "blue", "magenta"]
function parseColors(text) {
  var out = {}
  String(text || "").split("\n").forEach(function (line) {
    var m = line.match(/^\s*([a-z_]+)\s*=\s*"(#[0-9a-fA-F]{6})"\s*$/)
    if (m) out[m[1]] = m[2]
  })
  return out
}
function hues(colors, accent) {
  return HUES.map(function (k) { return colors[k] || accent })
}
