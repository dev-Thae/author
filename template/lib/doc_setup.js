// Shared Word set-up for the book and the self-tests: styles, numbering, headers, footers, page.
const d = require("docx");
const { PAGE, COLOR, FONT, SIZE } = require("./style");

const header = (text) => new d.Header({
  children: [new d.Paragraph({
    border: { bottom: { style: d.BorderStyle.SINGLE, size: 4, color: COLOR.lightGrey, space: 4 } },
    children: [new d.TextRun({ text, size: SIZE.header, color: COLOR.grey })],
  })],
});
const footer = () => new d.Footer({
  children: [new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [new d.TextRun({ children: [d.PageNumber.CURRENT], size: SIZE.header, color: COLOR.grey })] })],
});
const pageProps = (pageNumbers) => ({
  page: {
    size: { width: PAGE.width, height: PAGE.height },
    margin: { top: PAGE.margin, bottom: PAGE.margin, left: PAGE.margin, right: PAGE.margin, header: 708, footer: 708 },
    ...(pageNumbers ? { pageNumbers } : {}),
  },
});
const emptyHF = { headers: { default: new d.Header({ children: [] }) }, footers: { default: new d.Footer({ children: [] }) } };


const styles = {
    default: {
      document: { run: { font: FONT.body, size: SIZE.body, color: COLOR.text }, paragraph: { spacing: { after: 120, line: 276, lineRule: d.LineRuleType.AUTO } } },
      heading1: { run: { font: FONT.body, size: SIZE.h1, bold: true, color: COLOR.primary }, paragraph: { spacing: { before: 0, after: 240 }, keepNext: true, keepLines: true } },
      heading2: { run: { font: FONT.body, size: SIZE.h2, bold: true, color: COLOR.primary }, paragraph: { spacing: { before: 360, after: 120 }, keepNext: true, keepLines: true } },
      heading3: { run: { font: FONT.body, size: SIZE.h3, bold: true, color: COLOR.text }, paragraph: { spacing: { before: 240, after: 80 }, keepNext: true, keepLines: true } },
    },
    paragraphStyles: [
      { id: "Caption", name: "Caption", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT.body, size: SIZE.caption, italics: true, color: COLOR.grey },
        paragraph: { alignment: d.AlignmentType.CENTER, spacing: { before: 60, after: 240 } } },
      { id: "ChapterLabel", name: "Chapter Label", basedOn: "Normal", next: "Heading1", quickFormat: true,
        run: { font: FONT.body, size: SIZE.chapterLabel, bold: true, color: COLOR.accent, allCaps: true, characterSpacing: 30 },
        paragraph: { spacing: { before: 0, after: 60 }, keepNext: true } },
      { id: "Lead", name: "Lead", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT.body, size: 24, color: COLOR.text },
        paragraph: { spacing: { after: 200, line: 288, lineRule: d.LineRuleType.AUTO } } },
      { id: "Equation", name: "Equation", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT.math, size: SIZE.body },
        paragraph: { spacing: { before: 120, after: 160 } } },
      { id: "TOC1", name: "toc 1", basedOn: "Normal", next: "Normal",
        run: { font: FONT.body, size: SIZE.body, bold: true, color: COLOR.primary },
        paragraph: { spacing: { before: 160, after: 40 } } },
      { id: "TOC2", name: "toc 2", basedOn: "Normal", next: "Normal",
        run: { font: FONT.body, size: 21, color: COLOR.text },
        paragraph: { indent: { left: 440 }, spacing: { before: 0, after: 30 } } },
      { id: "FrontTitle", name: "Front Title", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT.body, size: SIZE.h1, bold: true, color: COLOR.primary },
        paragraph: { spacing: { before: 0, after: 240 } } },
    ],
  };

const numbering = {
    config: [
      { reference: "bullets", levels: [
        { level: 0, format: d.LevelFormat.BULLET, text: "•", alignment: d.AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } }, run: { color: COLOR.accent } } },
        { level: 1, format: d.LevelFormat.BULLET, text: "–", alignment: d.AlignmentType.LEFT, style: { paragraph: { indent: { left: 800, hanging: 260 } } } },
      ] },
      { reference: "steps", levels: [
        { level: 0, format: d.LevelFormat.DECIMAL, text: "%1.", alignment: d.AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 320 } }, run: { color: COLOR.primary, bold: true } } },
      ] },
    ],
  };

module.exports = { header, footer, pageProps, emptyHF, styles, numbering };
