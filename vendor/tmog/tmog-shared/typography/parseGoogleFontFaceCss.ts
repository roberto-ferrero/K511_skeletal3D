export type ParsedFontFace = {
  family: string;
  srcUrl: string;
  weight: string;
  style: string;
  unicodeRange?: string;
};

function declaration(body: string, property: string): string | undefined {
  const match = body.match(new RegExp(`${property}\\s*:\\s*([^;]+)`, "i"));
  return match?.[1]?.trim();
}

function unquote(value: string): string {
  return value.replace(/^['"]|['"]$/g, "");
}

export function parseGoogleFontFaceCss(css: string): ParsedFontFace[] {
  const faces: ParsedFontFace[] = [];
  const faceBlock = /@font-face\s*\{([\s\S]*?)\}/gi;
  let match: RegExpExecArray | null;

  while ((match = faceBlock.exec(css)) !== null) {
    const body = match[1];
    const familyRaw = declaration(body, "font-family");
    const src = declaration(body, "src");
    const urlMatch = src?.match(/url\((['"]?)([^'")]+)\1\)/);
    if (!familyRaw || !urlMatch?.[2]) continue;

    const unicodeRange = declaration(body, "unicode-range");
    const parsed: ParsedFontFace = {
      family: unquote(familyRaw),
      srcUrl: urlMatch[2],
      weight: declaration(body, "font-weight") ?? "400",
      style: declaration(body, "font-style") ?? "normal",
    };
    if (unicodeRange) parsed.unicodeRange = unicodeRange;
    faces.push(parsed);
  }

  return faces;
}
