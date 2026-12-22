// T-261222-102: 목록에 보일 제목. 작업일지 제목은 「2026.12.22 작업일지 v1.0.0」이라 날마다 같다 —
//   그날 무슨 일을 했는지 보이게 짧은 제목(milestone) → 한 줄 요약(summary) → 본문 첫 글 순서로 고른다. 글 쪽의 제목은 그대로 둔다.
const GENERIC = /^(\d{4}[.-]\d{2}[.-]\d{2} 작업일지|작업일지 \d{4}-)/;
const LIMIT = 72;

const clean = (text) => text
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/<[^>]+>/g, '')
  .replace(/[*_`~]+/g, '')
  .replace(/\s+/g, ' ')
  .trim();

export function shorten(text, limit = LIMIT) {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const space = cut.lastIndexOf(' ');
  return `${cut.slice(0, space > limit / 2 ? space : limit).replace(/[\s,·—-]+$/, '')}…`;
}

export function firstText(body = '') {
  for (const raw of body.split('\n')) {
    const line = raw.trim();
    if (!line || /^(#|---|\||```|<!--|import )/.test(line)) continue;
    const text = clean(line.replace(/^(>|[-*+]|\d+\.)\s+(\[[ x]\]\s*)?/, ''));
    if (text.length >= 8) return text;
  }
  return '';
}

export function headline(post) {
  const { title, milestone, summary } = post.data;
  if (!GENERIC.test(title)) return title;
  const picked = [milestone, summary, firstText(post.body)].map((v) => clean(v ?? '')).find(Boolean);
  return picked ? shorten(picked) : title;
}
