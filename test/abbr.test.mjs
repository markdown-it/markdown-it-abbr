import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import markdownit from 'markdown-it'
import { generateTests } from './helpers.mjs'

import abbr from '../index.mjs'

describe('markdown-it-abbr', function () {
  const md = markdownit({ linkify: true }).use(abbr)

  generateTests(fileURLToPath(new URL('fixtures/abbr.txt', import.meta.url)), md)

  it('updates inline children once for all abbreviation replacements', function () {
    const md = markdownit().use(abbr)
    let updates = 0

    // Count array replacements without relying on a timing threshold.
    md.core.ruler.before('abbr_replace', 'count_updates', state => {
      const inline = state.tokens.find(token => token.type === 'inline')
      let children = inline.children

      Object.defineProperty(inline, 'children', {
        get: () => children,
        set (value) {
          children = value
          updates++
        }
      })
    })

    const src = '*[A]: Alpha\n\n' + 'A\n'.repeat(64) + 'End.'
    const expected = '<abbr title="Alpha">A</abbr>\n'.repeat(64)
    assert.strictEqual(md.render(src), `<p>${expected}End.</p>\n`)
    assert.strictEqual(updates, 1)
  })

  it('limits the total length of abbreviation titles in document order', function () {
    // Two long titles leave just enough room for one short title.
    const title = 'x'.repeat(49999)
    const src = `*[A]: ${title}\n*[B]: ok\n\nA\n\nA\nA B B`
    const a = '<abbr title="long">A</abbr>'

    assert.strictEqual(md.render(src).replaceAll(title, 'long'),
      `<p>${a}</p>\n<p>${a}\nA <abbr title="ok">B</abbr> B</p>\n`)
  })
})
