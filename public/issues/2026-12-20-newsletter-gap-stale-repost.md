---
prevention_deferred: null
---

# 뉴스레터 서브스택 나흘 공백, 고치면서 내린 서비스 글을 검토 없이 다시 올림

- **발생 일자:** 2026-12-13 21:00 KST (첫 실패) · 2026-12-20 09:29 KST (검토 없는 재게시)
- **해결 일자:** 2026-12-20 09:41 KST
- **심각도:** high
- **재발 가능성:** medium
- **영향 범위:** 볼칸 일일 작업일지·뉴스레터 자동화(daily_worklog_newsletter·daily_public_publisher·daily_public_watchdog), 서브스택·네이버·홈페이지(work) 공개 채널

## 증상
- 대종님이 서브스택 앱에서 「12/9 뒤로 글이 안 올라온다」를 먼저 봤다(텔레그램 48378 「Substack는 버린 거냐」).
- 고친다며 볼칸이 12/13·12/16 원고를 다시 올렸다. 12/13 원고는 토스 미니앱 16개 출시기였다. 대종님이 서브스택 공유 메일을 보고 「내린 서비스를 왜 올리냐, 검토도 안 하고」(48391).

## 원인
1. 12/13: 서브스택·네이버 로그인 풀림, 홈페이지 PR 검사 실패(i18n). 12/16: 서브스택 `substack_editor_body_mismatch`(게시 단추 전 멈춤). 같은 원고를 12/20에 다시 넣으니 통과 — 원인은 그날 한 번의 편집기 상태로 추정(재현 안 됨).
2. 뉴스레터 채널 실패는 자동 재시도를 안 한다(`lookup_before_retry`). 아침 재점검은 매일 대종님 DM으로 알림을 보냈지만 「담당: 볼칸 Codex」였다. 코덱스는 12/03에 해지돼 아무도 일감으로 받지 않았다. 알림이 전달되면 장부 일감도 만들지 않는 설계였다.
3. 앞 고침 T-261215-204(에고 라이트로 게시)를 볼칸이 시험 운전만 보고 「첫 실제 게시는 12/16 예약」이라 적고 닫았다. 실제 게시 결과를 보는 예약을 걸지 않았다.
4. 12/20 복구 때 1주 전 원고를 기계 작업으로만 보고 다시 올렸다. 그사이 12/19에 토스 미니앱을 모두 내리기로 결정이 바뀐 것을 대조하지 않았다. 손으로 다시 올리는 경로에 검토 관문이 없었다.

## 조치
- 다시 올린 것 내림(지우지 않음): 서브스택 12/13·12/16 게시 취소 → 초안, 네이버 12/13(224523597111) 비공개, 홈페이지 ep187 자동 머지(#869) → 되돌림 PR daejong-page #898 머지, ep186 PR #857 은 머지 전 닫음.
- 재발 방지 코드 claude-automations #3237(main 45a884a):
  - `daily_public_watchdog.py`: 뉴스레터 채널 실패는 알림 전달과 상관없이 새 실패(날짜·채널)마다 장부 일감 1번. 알림에 일감 번호. 담당 문구 Codex → Claude.
  - `daily_public_publisher.py`: 이틀 넘은 뉴스레터 원고를 공개(--execute)하려면 `--stale-reviewed '<무엇을 대조했는지>'`(stdin 계약 `stale_reviewed`) 10자 이상 필요. 없으면 rc 6/4 로 막음.
  - 시험 `scripts/tests/test_publish_review_gates_261220_053.py` 8개, 변이 2개 RED→GREEN.
- 실수 장부: 볼칸 클로드 3건(조기 종결 5점, 검토 없는 재게시 7점, 영어 진행 글 4점).

## 예방 (Forcing function 우선)
- 뉴스레터 채널 실패가 알림으로만 끝나지 않는다: 아침 재점검이 새 실패마다 장부 일감을 만든다(차례판·순찰이 본다).
- 이틀 넘은 원고는 검토 기록 없이 공개되지 않는다: 게시 도구가 막고, 기록은 영수증 흐름에 남는다.
- 남은 사람 몫(코드로 못 막음): 게시 고침 티켓은 실제 공개 주소를 열어 본 뒤에만 닫는다 — 기억 feedback_fix_found_problems_immediately 와 함께 본다.

- **막을 코드/훅:** https://github.com/ssamssae/claude-automations/pull/3237 (scripts/daily_public_watchdog.py · scripts/daily_public_publisher.py · scripts/tests/test_publish_review_gates_261220_053.py)

## 재발 이력

## 관련 링크
- 커밋: claude-automations 45a884a (#3237), daejong-page #898(되돌림)·#869(잘못 머지)·#857(닫음)
- 티켓: T-261220-053(이번 고침), T-261215-204(조기 종결된 앞 고침)
- 상태 파일: 볼칸 `~/.claude/automations/state/daily-worklog-newsletter/health.json`, `2026-12-16T21KST/receipt.json`
- 텔레그램 메시지: id 48378, 48380, 48391
