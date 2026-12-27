2.0.2 / 2026-12-27
------------------

- Limited abbreviation length (200 characters) and count (1000 per document)
  to avoid "Regular expression too large" exception.
- Unfinished definitions, like `*[HTML]:` without a description, no longer split
  the surrounding paragraph in two.
- Fixed crash when you pass your own abbreviations list via `env`, and it is
  empty.


2.0.1 / 2026-12-27
------------------

- [Security] Fixed quadratic processing time for unclosed abbreviation labels.
- [Security] Fixed quadratic processing time when replacing abbreviations
  across text tokens.
- [Security] Limited the total length of abbreviation titles to prevent
  quadratic output growth. Abbreviations whose titles exceed
  the remaining budget stay as plain text.


2.0.0 / 2023-12-03
------------------

- Rewrite to ESM.
- Remove `dist/` from repo (build on package publish).


1.0.4 / 2016-08-31
------------------

- Fixed infinite loop caused by empty abbreviations like `*[]: foo`. Empty
  abbreviations are no longer parsed.


1.0.3 / 2016-01-05
------------------

- Fixed uc.micro use.


1.0.2 / 2015-12-31
------------------

- maintenance, bower files rebuild


1.0.1 / 2015-12-31
------------------

- Resolved collision with `linkify-it`.
- Extended list of start/stop punctuation characters to unicode ones.


1.0.0 / 2015-03-12
------------------

- Markdown-it 4.0.0 support. Use previous version for 2.x-3.x.


0.1.0 / 2015-01-04
------------------

- First release.
