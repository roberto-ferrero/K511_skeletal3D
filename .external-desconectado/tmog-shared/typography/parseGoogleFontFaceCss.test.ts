import { parseGoogleFontFaceCss } from "./parseGoogleFontFaceCss";

const GOOGLE_CSS_FIXTURE = `
@font-face {
  font-family: 'Titillium Web';
  font-style: normal;
  font-weight: 300;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/titilliumweb/v17/light.woff2) format('woff2');
  unicode-range: U+0000-00FF;
}
@font-face {
  font-family: "Titillium Web";
  font-style: italic;
  font-weight: 400;
  src: url("https://fonts.gstatic.com/s/titilliumweb/v17/italic.woff2") format("woff2");
}
`;

describe("parseGoogleFontFaceCss", () => {
  it("extracts family, weight, style, src url and unicode-range", () => {
    expect(parseGoogleFontFaceCss(GOOGLE_CSS_FIXTURE)).toEqual([
      {
        family: "Titillium Web",
        srcUrl: "https://fonts.gstatic.com/s/titilliumweb/v17/light.woff2",
        weight: "300",
        style: "normal",
        unicodeRange: "U+0000-00FF",
      },
      {
        family: "Titillium Web",
        srcUrl: "https://fonts.gstatic.com/s/titilliumweb/v17/italic.woff2",
        weight: "400",
        style: "italic",
      },
    ]);
  });

  it("returns an empty list when there are no @font-face rules", () => {
    expect(parseGoogleFontFaceCss("body { color: red }")).toEqual([]);
  });
});
