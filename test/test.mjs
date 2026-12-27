import { fileURLToPath } from 'node:url'
import { describe } from 'node:test'
import markdownit from 'markdown-it'
import { generateTests } from './helpers.mjs'

import abbr from '../index.mjs'

describe('markdown-it-abbr', function () {
  const md = markdownit({ linkify: true }).use(abbr)

  generateTests(fileURLToPath(new URL('fixtures/abbr.txt', import.meta.url)), md)
})
