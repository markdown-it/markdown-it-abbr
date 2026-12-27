// Enclose abbreviations in <abbr> tags
//
export default function abbr_plugin (md) {
  const escapeRE = md.utils.escapeRE

  // ASCII characters in Cc, Sc, Sm, Sk categories we should terminate on;
  // you can check character classes here:
  // http://www.unicode.org/Public/UNIDATA/UnicodeData.txt
  const OTHER_CHARS = ' \r\n$+<=>^`|~'

  const UNICODE_PUNCT_RE = md.utils.lib.ucmicro.P.source
  const UNICODE_SPACE_RE = md.utils.lib.ucmicro.Z.source

  // Keep the search regexp size bounded
  const MAX_LABEL_LENGTH = 200
  const MAX_ABBREVIATIONS = 1000

  function abbr_def (state, startLine, endLine, silent) {
    let labelEnd = -1
    let pos = state.bMarks[startLine] + state.tShift[startLine]
    const max = state.eMarks[startLine]

    if (pos + 2 >= max) { return false }

    if (state.src.charCodeAt(pos++) !== 0x2A/* * */) { return false }
    if (state.src.charCodeAt(pos++) !== 0x5B/* [ */) { return false }

    const labelStart = pos

    for (; pos < max; pos++) {
      if (pos - labelStart > MAX_LABEL_LENGTH) { return false }

      const ch = state.src.charCodeAt(pos)
      if (ch === 0x5B /* [ */) {
        return false
      } else if (ch === 0x5D /* ] */) {
        labelEnd = pos
        break
      } else if (ch === 0x5C /* \ */) {
        pos++
      }
    }

    if (labelEnd < 0 || state.src.charCodeAt(labelEnd + 1) !== 0x3A/* : */) {
      return false
    }

    const label = state.src.slice(labelStart, labelEnd).replace(/\\(.)/g, '$1')
    const title = state.src.slice(labelEnd + 2, max).trim()
    if (label.length === 0) { return false }
    if (title.length === 0) { return false }

    if (silent) { return true }

    if (!state.env.abbreviations) { state.env.abbreviations = {} }
    // prepend ':' to avoid conflict with Object.prototype members
    if (typeof state.env.abbreviations[':' + label] === 'undefined') {
      state.env.abbreviations[':' + label] = title
    }

    state.line = startLine + 1
    return true
  }

  function abbr_replace (state) {
    const blockTokens = state.tokens

    if (!state.env.abbreviations) { return }

    // Repeating long titles can produce quadratic output. Use the same
    // document-wide limit as markdown-it uses for reference links.
    let titleBudget = Math.max(100000, state.src.length)

    // Only the first definitions of the document are used, the rest are ignored
    const keys = Object.keys(state.env.abbreviations).slice(0, MAX_ABBREVIATIONS)

    const regSimple = new RegExp('(?:' +
      keys.map(function (x) {
        return x.slice(1)
      }).sort(function (a, b) {
        return b.length - a.length
      }).map(escapeRE).join('|') +
    ')')

    const regText = '(^|' + UNICODE_PUNCT_RE + '|' + UNICODE_SPACE_RE +
                    '|[' + OTHER_CHARS.split('').map(escapeRE).join('') + '])' +
            '(' + keys.map(function (x) {
      return x.slice(1)
    }).sort(function (a, b) {
      return b.length - a.length
    }).map(escapeRE).join('|') + ')' +
            '($|' + UNICODE_PUNCT_RE + '|' + UNICODE_SPACE_RE +
                    '|[' + OTHER_CHARS.split('').map(escapeRE).join('') + '])'

    const reg = new RegExp(regText, 'g')

    for (let j = 0, l = blockTokens.length; j < l; j++) {
      if (blockTokens[j].type !== 'inline') { continue }
      const tokens = blockTokens[j].children
      const replacements = []
      let newTokensLength = tokens.length

      // Spend the title budget in document order.
      for (let i = 0; i < tokens.length; i++) {
        const currentToken = tokens[i]
        if (currentToken.type !== 'text') { continue }

        let pos = 0
        const text = currentToken.content
        reg.lastIndex = 0
        const nodes = []

        // fast regexp run to determine whether there are any abbreviated words
        // in the current token
        if (!regSimple.test(text)) { continue }

        let m

        while ((m = reg.exec(text))) {
          // The next match can start at this delimiter even if we skip this one.
          reg.lastIndex -= m[3].length

          const title = state.env.abbreviations[':' + m[2]]
          if (title.length > titleBudget) { continue }
          titleBudget -= title.length

          if (m.index > 0 || m[1].length > 0) {
            const token = new state.Token('text', '', 0)
            token.content = text.slice(pos, m.index + m[1].length)
            nodes.push(token)
          }

          const token_o = new state.Token('abbr_open', 'abbr', 1)
          token_o.attrs = [['title', title]]
          nodes.push(token_o)

          const token_t = new state.Token('text', '', 0)
          token_t.content = m[2]
          nodes.push(token_t)

          const token_c = new state.Token('abbr_close', 'abbr', -1)
          nodes.push(token_c)

          pos = reg.lastIndex
        }

        if (!nodes.length) { continue }

        if (pos < text.length) {
          const token = new state.Token('text', '', 0)
          token.content = text.slice(pos)
          nodes.push(token)
        }

        replacements.push({ index: i, nodes })
        newTokensLength += nodes.length - 1
      }

      if (replacements.length === 0) { continue }

      // Rebuild the token array just once.
      const newTokens = new Array(newTokensLength)
      let newTokenIndex = 0
      let replacementIndex = 0

      for (let i = 0; i < tokens.length; i++) {
        const replacement = replacements[replacementIndex]
        if (replacement && replacement.index === i) {
          for (const node of replacement.nodes) {
            newTokens[newTokenIndex++] = node
          }
          replacementIndex++
        } else {
          newTokens[newTokenIndex++] = tokens[i]
        }
      }

      blockTokens[j].children = newTokens
    }
  }

  md.block.ruler.before('reference', 'abbr_def', abbr_def, { alt: ['paragraph', 'reference'] })

  md.core.ruler.after('linkify', 'abbr_replace', abbr_replace)
};
