import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escapeHtml, formatTimestamp } from '../src/html.ts';
import { parseMultipart } from '../src/multipart.ts';

test('escapeHtml escapes markup characters', () => {
  assert.equal(escapeHtml('<b class="x">&\'</b>'), '&lt;b class=&quot;x&quot;&gt;&amp;&#39;&lt;/b&gt;');
  assert.equal(escapeHtml('plain text'), 'plain text');
});

test('formatTimestamp renders a Django-style date', () => {
  const text = formatTimestamp(new Date(2025, 1, 25, 15, 4));
  assert.equal(text, 'Feb. 25, 2025, 3:04 p.m.');
  assert.equal(formatTimestamp(new Date(2025, 0, 1, 0, 30)), 'Jan. 1, 2025, 12:30 a.m.');
});

test('parseMultipart splits text fields and files', () => {
  const boundary = '----nodeblogboundary';
  const body = Buffer.from(
    [
      `--${boundary}`,
      'Content-Disposition: form-data; name="title"',
      '',
      'Hello post',
      `--${boundary}`,
      'Content-Disposition: form-data; name="body"',
      '',
      'Some body text',
      `--${boundary}`,
      'Content-Disposition: form-data; name="img"; filename="pic.png"',
      'Content-Type: image/png',
      '',
      'BINARYDATA',
      `--${boundary}--`,
      '',
    ].join('\r\n'),
  );
  const parsed = parseMultipart(body, `multipart/form-data; boundary=${boundary}`);
  assert.equal(parsed.fields.get('title'), 'Hello post');
  assert.equal(parsed.fields.get('body'), 'Some body text');
  const file = parsed.files.get('img');
  assert.ok(file);
  assert.equal(file.filename, 'pic.png');
  assert.equal(file.contentType, 'image/png');
  assert.equal(file.data.toString('utf8'), 'BINARYDATA');
});
