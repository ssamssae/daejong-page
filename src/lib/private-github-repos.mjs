// T-261223-005: 로그인 없이 https://github.com/<주인>/<이름> 이 404 인 저장소.
// 2026-12-23 macmini 실측(인증 없는 HEAD, 리다이렉트를 따라가지 않음).
// 공개(200)로 바뀌면 이 목록에서 뺀다. 302 인 github.com/settings 는 저장소가 아니라 넣지 않는다.
export const PRIVATE_GITHUB_REPOS = [
  'ssamssae/babmeokja',
  'ssamssae/cheotireum',
  'ssamssae/choso',
  'ssamssae/claude-automations',
  'ssamssae/claude-skills',
  'ssamssae/fleet-state',
  'ssamssae/hanjul',
  'ssamssae/jarvis-mac',
  'ssamssae/lotto-calc',
  'ssamssae/motjayo',
  'ssamssae/review_radar',
  'ssamssae/simple_memo_app',
];
