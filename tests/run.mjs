// node tests/run.mjs : checks Model.js and Demo.js, and that the i18n
// catalogs share their keys.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'

const root = new URL('..', import.meta.url).pathname
function load(file) {
  const ctx = {}
  vm.createContext(ctx)
  vm.runInContext(fs.readFileSync(root + file, 'utf8').replace(/^\.pragma library\s*$/m, ''), ctx)
  return ctx
}
const M = load('Model.js'), D = load('Demo.js')
let n = 0
function test(name, fn) { fn(); n++; console.log('ok', name) }

test('normalizeVersion', () => {
  assert.equal(M.normalizeVersion('4.6.0-1'), '4.6.0')
  assert.equal(M.normalizeVersion('4.6.0rc1-1'), '4.6.0-rc1')
  assert.equal(M.normalizeVersion('4.6.0.rc2-1'), '4.6.0-rc2')
  assert.equal(M.normalizeVersion('4.6.0.r12.gabc123-1'), '4.6.0')
  assert.equal(M.normalizeVersion('4.6-1'), '4.6.0')
  assert.equal(M.normalizeVersion('dev (abc123)'), '')
  assert.equal(M.normalizeVersion(''), '')
  assert.equal(M.normalizeVersion('$(rm -rf ~)'), '')
})

test('compare and decide', () => {
  assert.equal(M.compare('4.6.0', '4.5.0'), 1)
  assert.equal(M.compare('4.6.0-rc1', '4.6.0'), -1)
  assert.equal(M.compare('4.6.0-rc2', '4.6.0-rc1'), 1)
  assert.equal(M.compare('4.10.0', '4.9.0'), 1)
  assert.equal(M.decide('', '4.6.0'), 'remember')
  assert.equal(M.decide('4.5.0', '4.6.0'), 'party')
  assert.equal(M.decide('4.6.0', '4.6.0'), 'none')
  assert.equal(M.decide('4.6.0', '4.5.0'), 'none')       // a downgrade is no party
  assert.equal(M.decide('4.6.0', ''), 'none')
})

test('parseState', () => {
  assert.equal(M.parseState('{"seen":"4.6.0"}').seen, '4.6.0')
  assert.equal(M.parseState('{"seen":"<b>"}').seen, '')
  assert.equal(M.parseState('nope').seen, '')
})

test('clean keeps only safe shapes', () => {
  const raw = JSON.parse(fs.readFileSync(root + 'tests/fixture-4.6.json', 'utf8'))
  const d = M.clean(raw, '4.6.0')
  assert.equal(d.version, '4.6.0'); assert.equal(d.previous, '4.5.0')
  assert.ok(d.commits > 1000)
  assert.ok(d.people.length > 10 && d.people.length <= 60)
  assert.equal(d.highlights.length, 4)
  const bad = M.clean({ version: '4.6.0', commits: 'x', people: ['ok', '<img src=x>', 'a b', 'ok', 'x'.repeat(50)],
                        highlights: ['<b>fine</b>', 'y'.repeat(80), 7], peopleTotal: -3 }, '')
  assert.deepEqual(Array.from(bad.people), ['ok'])
  assert.equal(bad.commits, 0)
  assert.equal(bad.peopleTotal, 1)
  assert.deepEqual(Array.from(bad.highlights), ['<b>fine</b>', '7'])   // shown as plain text
  assert.equal(M.clean(null, '4.6.0-1').version, '4.6.0')
})

test('parseColors and hues', () => {
  const c = M.parseColors('red = "#f7768e"\nblue = "#7aa2f7"\nbad = "red"\n')
  assert.equal(c.red, '#f7768e'); assert.equal(c.bad, undefined)
  assert.deepEqual(Array.from(M.hues(c, '#ffffff')), ['#f7768e', '#ffffff', '#ffffff', '#ffffff', '#7aa2f7', '#ffffff'])
})

test('demo timeline lines up with the music', () => {
  assert.ok(Math.abs(D.BEAT - 60 / 128) < 1e-9)
  assert.ok(D.LENGTH > 15.5 && D.LENGTH < 16.6)          // ends before the music's tail
})

test('layout is deterministic and every particle lands on the mark', () => {
  const data = { commits: 1472 }
  const a = D.layout(data), b = D.layout(data)
  assert.equal(a.parts.length, 1472)
  assert.deepEqual(JSON.stringify(a.parts[7]), JSON.stringify(b.parts[7]))
  for (const p of a.parts) {
    assert.ok(p.arrive <= 12, 'lands before the drop')
    const at = D.particleAt(p, 11.95)
    assert.ok(at && at.landed === 1)
    assert.ok(Math.abs(at.x) <= 0.51 && Math.abs(at.y) <= 0.51)
  }
  assert.equal(D.layout({ commits: 0 }).parts.length, 900)
  assert.equal(D.layout({ commits: 99999 }).parts.length, D.MAX_PARTICLES)
})

test('texts: each section shows what it should', () => {
  const s = { commits: n => n + ' commits', greetz: (n, v) => n + ' made ' + v, outro: v => 'fun ' + v }
  const data = { version: '4.6.0', previous: '4.5.0', commits: 1472, people: ['dhh', 'emirb'], peopleTotal: 94, highlights: ['A', 'B', 'C', 'D'] }
  const at = b => D.texts(b * D.BEAT, data, s)
  assert.ok(at(1).cmd && !at(1).done)
  assert.match(at(2.5).done.text, /4\.5 {2}→ {2}4\.6$/)
  assert.equal(at(11.9).counter.text, '1472 commits')
  assert.equal(at(13).version.text, '4.6')
  assert.equal(at(17).head.text, 'A'); assert.equal(at(23).head.text, 'D')
  assert.equal(at(17).index.text, '01  /  04')
  assert.equal(at(26).greetSub.text, '94 made 4.6')
  assert.ok(at(26).names.length > 0)
  assert.equal(at(32).outro.text, 'fun 4.6')
  // Without data the demo still plays: no counter, no headlines, no greetz.
  const bare = b => D.texts(b * D.BEAT, { version: '4.6.0' }, s)
  assert.ok(!bare(8).counter && !bare(17).head && !bare(26).greet && bare(13).version)
})

test('shortVersion', () => {
  assert.equal(D.shortVersion('4.6.0'), '4.6')
  assert.equal(D.shortVersion('4.6.1'), '4.6.1')
  assert.equal(D.shortVersion('4.7.0-rc1'), '4.7 RC1')
})

test('i18n catalogs share their keys', () => {
  const files = fs.readdirSync(root + 'i18n').filter(f => f.endsWith('.json'))
  const keys = f => Object.keys(JSON.parse(fs.readFileSync(root + 'i18n/' + f, 'utf8'))).sort().join()
  for (const f of files) assert.equal(keys(f), keys('en.json'), f)
})

import { execFileSync } from 'node:child_process'
test('fetch script refuses odd versions without touching the network', () => {
  for (const v of ['', '../x', '4.6; rm -rf ~', '$(id)'])
    assert.equal(execFileSync(root + 'bin/party-fetch', [v], { encoding: 'utf8' }).trim(), '{}')
})
console.log(n + ' passed')
test('light themes are spotted', () => {
  assert.equal(D.isLight({ r: 0.94, g: 0.95, b: 0.96 }), true)
  assert.equal(D.isLight({ r: 0.1, g: 0.1, b: 0.15 }), false)
})

const same = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m)
const rc2 = fs.readFileSync(root + 'tests/notes-4.6.0-rc2.md', 'utf8')
const final = fs.readFileSync(root + 'tests/notes-4.6.0.md', 'utf8')
const bullets = (md, title) => {
  const part = md.replace(/\r/g, '').split(/^## /m).find(x => x.startsWith(title + '\n'))
  return part.split('\n').filter(l => /^[-*] /.test(l)).length
}

test('release notes: every line of every section is read', () => {
  const n = M.parseNotes(rc2, final)
  const got = Object.fromEntries(n.sections.map(s => [s.title, s.items.length]))
  for (const t of ['New in rc2', 'Highlights', 'Features', 'Fixes']) assert.equal(got[t], bullets(rc2, t), t)
  same(Object.values(got), [8, 18, 74, 56])
  assert.equal(n.news, 'https://omarchy.org/news/2026/12/omarchy-4-6/')
  assert.equal(n.intro.length, 3)
  assert.ok(n.intro.every(p => !/iso|SHA256|Release notes/.test(p)))
})

test('release notes: titles, credits, notes and markup', () => {
  const n = M.parseNotes(rc2, final)
  const h = n.sections.find(s => s.kind === 'highlights').items[0]
  assert.equal(h.title, 'Local models for your agents')
  assert.ok(h.text.startsWith('Open the agents panel with Super + Ctrl + X, or run omarchy models use best text'))
  const f = n.sections.find(s => s.kind === 'features').items
  same(f[0].by, ['outfoxxed'])
  assert.equal(f[0].prs, 4)
  assert.equal(f[0].note, 'plus systemd-boot support, HiDPI simpledrm scaling, and direct desktop-to-logo shutdown fade')
  assert.equal(f.find(x => x.text.startsWith('Make Glassy')).text, 'Make Glassy windows apply to every window, terminals and floating workspaces included')
  assert.ok(f.find(x => x.text.startsWith('Open the agents panel')).note.startsWith('If you still had it bound'))
  const all = n.sections.flatMap(s => s.items)
  assert.ok(all.every(x => !/\*\*|`|\]\(|\bby @/.test(x.title + x.text + x.note)))
  assert.ok(all.filter(x => !x.title).every(x => x.by.length > 0))
})

test('What\'s new shows every item once, in order, and fits its pages', () => {
  const notes = M.parseNotes(rc2, final)
  const plan = M.tourPages({ version: '4.6.0', notes })
  assert.equal(plan.pages[0].type, 'cover')
  assert.equal(plan.pages[plan.pages.length - 1].type, 'thanks')
  same(plan.sections.map(s => s.kind), ['highlights', 'features', 'fixes'])   // a final release skips "New in rc2"
  for (const s of notes.sections.filter(s => s.kind !== 'recap')) {
    const shown = plan.pages.filter(p => p.title === s.title).flatMap(p => p.type === 'card' ? [p.item] : p.columns.flat())
    same(shown, s.items, s.title)
  }
  assert.equal(M.tourPages({ version: '4.6.0-rc2', notes }).sections[0].kind, 'recap')
  for (const p of plan.pages.filter(p => p.type === 'list'))
    for (const col of p.columns) assert.ok(col.length === 1 || col.reduce((a, it) => a + M.itemLines(it, 56) + 0.6, 0) <= 22)
})

test('notes are cleaned before they are kept or shown', () => {
  const c = M.clean({ version: '4.6.0', notes: { intro: ['a\u0000b'], news: 'https://evil.example/x',
    sections: [{ kind: 'script', title: 'X', items: [{ text: 'hi', by: ['ok', 'bad name', '$(id)'], prs: 1e9 }, null, { text: '' }] }] } }, '')
  assert.equal(c.notes.intro[0], 'a b')
  assert.equal(c.notes.news, '')
  assert.equal(c.notes.sections[0].kind, 'other')
  same(c.notes.sections[0].items, [{ title: '', text: 'hi', by: ['ok'], prs: 99, note: '' }])
  same(M.clean(null, '4.6.0').notes, { intro: [], news: '', sections: [] })
  const big = M.parseNotes('## Fixes\n' + Array.from({ length: 900 }, (_, i) => '- Fix ' + i + ' by @a in #1').join('\n'))
  assert.equal(big.sections[0].items.length, 400)
})

test('a final release with no list reads its last release candidate', () => {
  const src = fs.readFileSync(root + 'bin/party-fetch', 'utf8')
  assert.ok(src.includes('-rc[0-9]+$') && src.includes('notesMarkdown'))
  assert.equal(M.parseNotes(final, '').sections.length, 0)
})

test('the party reads in order: chapters, a clean intro, tidy names', () => {
  const s = { commits: n => n + ' commits', greetz: (n, v) => n + ' made ' + v, outro: v => 'fun ' + v, chapter: k => k, more: n => '+' + n }
  const people = Array.from({ length: 60 }, (_, i) => 'person' + i)
  const data = { version: '4.6.0', previous: '4.5.0', commits: 1472, people, peopleTotal: 94, highlights: ['A', 'B', 'C', 'D'] }
  const at = b => D.texts(b * D.BEAT, data, s)
  const lit = b => [0, 1, 2, 3, 4].find(c => at(b)['chap' + c].bold)
  assert.equal(lit(2), 0); assert.equal(lit(8), 1); assert.equal(lit(13), 2); assert.equal(lit(20), 3); assert.equal(lit(27), 4)
  // Nothing flies over the terminal line.
  const L = D.layout(data)
  for (const p of L.parts) assert.ok(p.arrive - p.fly >= 4.09)
  // The names: 35 slots in five columns, every one on screen, no two on one spot.
  const names = at(30).names
  assert.equal(names.length, 35)
  assert.equal(new Set(names.map(n => n.x.toFixed(3) + ',' + n.y.toFixed(3))).size, 35)
  assert.ok(names.every(n => n.x > 0.15 && n.x < 0.85 && n.y > 0.45 && n.y < 0.86))
  assert.equal(at(30).more.text, '+59')
})
console.log('all passed')
