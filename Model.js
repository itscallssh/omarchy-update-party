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
    highlights: [],
    notes: cleanNotes(d.notes)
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

// ------------------------------------------------------------ release notes
// What's new, after the party, shows every line of the release notes. They
// come from the GitHub release as markdown; this turns them into plain parts:
//   { intro: [paragraph], news: url,
//     sections: [{ kind, title, items: [{ title, text, by: [login], prs, note }] }] }
// kind is "highlights", "features", "fixes", "recap" (New in rcN) or "other".
// Nothing here is markup any more: the tour draws it all as plain text.

var MAX_ITEMS = 400
function inline(s) {
  return str(String(s || "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")      // [text](url) -> text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " "), 1200)
}

// "Add X by @dhh and @emirb in #1, #2 and #3 (plus Y in #4)"
//   -> { text: "Add X", by: ["dhh", "emirb"], prs: 4, note: "plus Y" }
function credit(line) {
  var m = line.match(/^(.*?),? by ((?:@[A-Za-z0-9-]+(?:,? (?:and )?|, ))*@[A-Za-z0-9-]+),?(?: in ((?:#\d+(?:,? (?:and )?|, ))*#\d+))?\s*(.*)$/)
  if (!m) return { text: line, by: [], prs: 0, note: "" }
  var by = (m[2].match(/@[A-Za-z0-9-]+/g) || []).map(function (s) { return s.slice(1) }).filter(function (s) { return LOGIN.test(s) })
  var prs = m[3] ? (m[3].match(/#\d+/g) || []).length : 0
  var tail = m[4].replace(/^\((.*)\)$/, "$1").trim()
  prs += (tail.match(/#\d+/g) || []).length
  tail = tail.replace(/,? in #\d+(?:(?:,| and|, and) #\d+)*/g, "").trim()
  return { text: m[1].trim(), by: by, prs: prs, note: tail }
}

function sectionKind(title) {
  var t = title.toLowerCase()
  if (/^new in (rc|beta|alpha)/.test(t)) return "recap"
  if (t.indexOf("highlight") === 0) return "highlights"
  if (t.indexOf("feature") === 0 || t.indexOf("improvement") === 0) return "features"
  if (t.indexOf("fix") === 0 || t.indexOf("bug") === 0) return "fixes"
  return "other"
}

// Paragraphs that are about getting the release, not about what is in it.
function isChrome(p) {
  return /^>|iso\.omarchy|SHA256|^\*\*[^*]+:\*\*$|^Install on new machines|^Try it on an existing machine|^Note:|^Changes since|^\[?Release notes|^Download/i.test(p)
}

function countItems(n) { var c = 0; for (var i = 0; i < n.sections.length; i++) c += n.sections[i].items.length; return c }

function parseNotes(md, introMd) {
  var out = { intro: [], news: "", sections: [] }
  var text = String(md || "").replace(/\r/g, "").slice(0, 300000)
  var newsMatch = (String(introMd || "") + "\n" + text).match(/https:\/\/omarchy\.org\/news\/\d{4}\/\d{2}\/[a-z0-9-]+\/?/g)
  if (newsMatch) out.news = newsMatch[newsMatch.length - 1]
  var lines = text.split("\n")
  var sec = null, item = null, para = []
  function flushPara() {
    if (!para.length) return
    var p = para.join(" ").trim(); para = []
    if (!sec && p && !isChrome(p) && out.intro.length < 8) out.intro.push(inline(p))
  }
  for (var i = 0; i < lines.length; i++) {
    var raw = lines[i], l = raw.trim()
    var h = l.match(/^#{2,3}\s+(.+)$/)
    if (h) {
      flushPara(); item = null
      sec = { kind: sectionKind(inline(h[1])), title: inline(h[1]), items: [] }
      out.sections.push(sec)
      continue
    }
    if (!l) { flushPara(); item = null; continue }
    var b = raw.match(/^[-*]\s+(.*)$/)
    if (b && sec) {
      var body = b[1]
      var tm = body.match(/^\*\*(.+?):?\*\*:?\s*(.*)$/)
      var it
      if (tm) it = { title: inline(tm[1]).replace(/:$/, ""), text: inline(tm[2]), by: [], prs: 0, note: "" }
      else { var c = credit(inline(body)); it = { title: "", text: c.text, by: c.by, prs: c.prs, note: c.note } }
      if (it.text || it.title) {
        if (countItems(out) < MAX_ITEMS) sec.items.push(it)
        item = it
      }
      continue
    }
    if (item && /^\s{2,}\S/.test(raw)) {      // an indented line belongs to the item above
      item.note = (item.note ? item.note + " " : "") + inline(l)
      continue
    }
    if (!sec) para.push(l)
    else item = null
  }
  flushPara()
  out.sections = out.sections.filter(function (s) { return s.items.length > 0 })
  // A cleaner intro from the final release, when it has one.
  if (introMd) {
    var alt = parseNotes(introMd, "").intro
    if (alt.length) out.intro = alt
  }
  return out
}

// The sections the tour shows, in order. "New in rc2" only matters to people
// on that release candidate; on a final release its lines are all in the
// Features and Fixes already, so it is left out there.
var ORDER = { recap: -1, highlights: 0, features: 1, fixes: 2, other: 3 }
function tourSections(notes, version) {
  var rc = /-(rc|beta|alpha)\d+$/.test(String(version || ""))
  var list = (notes && notes.sections || []).filter(function (s) { return s.kind !== "recap" || rc })
  return list.slice().sort(function (a, b) { return ORDER[a.kind] - ORDER[b.kind] })
}

// Splits list items into columns that fit: each item takes its wrapped lines
// (perLine characters a line) plus one for its credit and its note.
function lineCount(s, perLine) { return s ? Math.max(1, Math.ceil(s.length / perLine)) : 0 }
function itemLines(it, perLine) {
  return lineCount(it.text, perLine) + (it.title ? 1 : 0) + lineCount(it.note, perLine * 1.15) + 1
}
function paginate(items, budget, perLine) {
  var pages = [], page = [], used = 0
  for (var i = 0; i < items.length; i++) {
    var n = itemLines(items[i], perLine) + 0.6
    if (page.length && used + n > budget) { pages.push(page); page = []; used = 0 }
    page.push(items[i]); used += n
  }
  if (page.length) pages.push(page)
  return pages
}

// Every page of the tour: the cover, one card per highlight, two columns a
// page for the rest, and the thanks at the end.
function tourPages(release, opts) {
  var o = opts || {}
  var notes = release && release.notes
  var pages = [{ type: "cover" }]
  var secs = tourSections(notes, release && release.version)
  for (var s = 0; s < secs.length; s++) {
    var sec = secs[s]
    if (sec.kind === "highlights" || sec.kind === "recap") {
      for (var i = 0; i < sec.items.length; i++)
        pages.push({ type: "card", section: s, kind: sec.kind, title: sec.title, item: sec.items[i], index: i, count: sec.items.length })
    } else {
      var cols = paginate(sec.items, o.budget || 22, o.perLine || 56)
      var done = 0
      for (var c = 0; c < cols.length; c += 2) {
        var left = cols[c], right = cols[c + 1] || []
        pages.push({ type: "list", section: s, kind: sec.kind, title: sec.title, columns: [left, right],
                     first: done + 1, last: done + left.length + right.length, count: sec.items.length })
        done += left.length + right.length
      }
    }
  }
  pages.push({ type: "thanks" })
  return { pages: pages, sections: secs.map(function (x) { return { kind: x.kind, title: x.title, count: x.items.length } }) }
}

// Keeps only what the tour can show, in the shapes it expects (for the cache
// and anything else read from disk).
function cleanNotes(n) {
  var out = { intro: [], news: "", sections: [] }
  if (!n || typeof n !== "object") return out
  if (Array.isArray(n.intro)) for (var i = 0; i < n.intro.length && out.intro.length < 8; i++) { var p = str(n.intro[i], 1200); if (p) out.intro.push(p) }
  if (typeof n.news === "string" && /^https:\/\/omarchy\.org\/news\/\d{4}\/\d{2}\/[a-z0-9-]+\/?$/.test(n.news)) out.news = n.news
  var total = 0
  var secs = Array.isArray(n.sections) ? n.sections : []
  for (var s = 0; s < secs.length && out.sections.length < 12; s++) {
    var sec = secs[s]; if (!sec || !Array.isArray(sec.items)) continue
    var kind = ["highlights", "features", "fixes", "recap", "other"].indexOf(sec.kind) >= 0 ? sec.kind : "other"
    var c = { kind: kind, title: str(sec.title, 60) || kind, items: [] }
    for (var k = 0; k < sec.items.length && total < MAX_ITEMS; k++) {
      var it = sec.items[k]; if (!it) continue
      var by = Array.isArray(it.by) ? it.by.map(String).filter(function (x) { return LOGIN.test(x) }).slice(0, 8) : []
      var e = { title: str(it.title, 120), text: str(it.text, 1200), by: by,
                prs: Math.max(0, Math.min(99, Math.floor(Number(it.prs) || 0))), note: str(it.note, 600) }
      if (e.text || e.title) { c.items.push(e); total++ }
    }
    if (c.items.length) out.sections.push(c)
  }
  return out
}
