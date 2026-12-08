// Support pasted Markdown line breaks and space entities while keeping content plain text.
export function formatPostText(text: string) {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/\\\n/g, "\n")
    .replace(/&#x20;|&#32;/gi, " ")
    .replace(/&nbsp;|&#160;|&#xa0;/gi, "\u00a0");
}
