// Optional second language for the glossary (Appendix B). Leave `language` null for an English-only glossary.
// To add a column, set the language name as it should appear in the table header and give every term,
// keyed by the English term exactly as written in a `gloss` entry. build.js warns about missing terms.
//   module.exports = { language: "Türkçe", terms: { "series connection": "seri bağlantı", ... } };
module.exports = {
  language: null,
  terms: {},
};
