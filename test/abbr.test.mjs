import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import markdownit from 'markdown-it'
import { generateTests } from './helpers.mjs'

import abbr from '../index.mjs'

describe('markdown-it-abbr', function () {
  const md = markdownit({ linkify: true }).use(abbr)

  generateTests(fileURLToPath(new URL('fixtures/abbr.txt', import.meta.url)), md)

  it('accepts an empty abbreviations object in env', function () {
    assert.strictEqual(md.render('a, b', { abbreviations: {} }), '<p>a, b</p>\n')
  })

  it('limits the total length of abbreviation titles in document order', function () {
    // Two long titles leave just enough room for one short title.
    const title = 'x'.repeat(49999)
    const src = `*[A]: ${title}\n*[B]: ok\n\nA\n\nA\nA B B`
    const a = '<abbr title="long">A</abbr>'

    assert.strictEqual(md.render(src).replaceAll(title, 'long'),
      `<p>${a}</p>\n<p>${a}\nA <abbr title="ok">B</abbr> B</p>\n`)
  })

  it('limits the label length', function () {
    const ok = 'a'.repeat(200)
    const long = 'a'.repeat(201)

    assert.strictEqual(md.render(`*[${ok}]: b\n\n${ok}`), `<p><abbr title="b">${ok}</abbr></p>\n`)
    assert.strictEqual(md.render(`*[${long}]: b\n\n${long}`), `<p>*[${long}]: b</p>\n<p>${long}</p>\n`)
  })

  it('limits the number of abbreviations', function () {
    const defs = Array.from({ length: 1001 }, (_, i) => `*[a${i}]: b\n`).join('')

    assert.strictEqual(md.render(`${defs}\na999 a1000`), '<p><abbr title="b">a999</abbr> a1000</p>\n')
  })
})

describe('Pathological', function () {
  const md = markdownit().use(abbr)

  it('many text tokens with abbreviations', function () {
    const start = performance.now()
    md.render('*[a]: b\n\n' + 'a\n'.repeat(50000))
    assert.ok(performance.now() - start < 5000)
  })

  it('many unclosed labels, document starts with a colon', function () {
    const start = performance.now()
    md.render(':\n\n' + '*[a\n'.repeat(10000))
    assert.ok(performance.now() - start < 5000)
  })
})
