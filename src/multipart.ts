/**
 * A minimal multipart/form-data parser: enough for the blog's PostForm
 * (two text fields and one optional image file), with no dependencies.
 */
export interface MultipartFile {
  filename: string;
  contentType: string;
  data: Buffer;
}

export interface MultipartResult {
  fields: Map<string, string>;
  files: Map<string, MultipartFile>;
}

export function parseMultipart(body: Buffer, contentType: string): MultipartResult {
  const result: MultipartResult = { fields: new Map(), files: new Map() };
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  if (!match) return result;
  const boundary = Buffer.from(`--${(match[1] ?? match[2]).trim()}`);
  const delimiter = Buffer.from(`\r\n${boundary}`);
  const parts: Buffer[] = [];
  let start = body.indexOf(boundary);
  while (start !== -1) {
    const next = body.indexOf(delimiter, start + boundary.length);
    if (next === -1) break;
    // Skip the boundary's trailing \r\n before the part content.
    parts.push(body.subarray(start + boundary.length + 2, next));
    start = next;
  }
  for (const part of parts) {
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd === -1) continue;
    const headerText = part.subarray(0, headerEnd).toString('utf8');
    const data = part.subarray(headerEnd + 4);
    const disposition = /content-disposition:[^\n]*form-data[^\n]*/i.exec(headerText)?.[0] ?? '';
    const name = /name="([^"]*)"/i.exec(disposition)?.[1];
    if (name === undefined) continue;
    const filename = /filename="([^"]*)"/i.exec(disposition)?.[1];
    if (filename === undefined) {
      result.fields.set(name, data.toString('utf8'));
    } else {
      const partContentType = /content-type:[ \t]*([^\r\n]+)/i.exec(headerText)?.[1]?.trim() ?? 'application/octet-stream';
      result.files.set(name, { filename, contentType: partContentType, data });
    }
  }
  return result;
}
