"""Regression checks for the built public catalog and share metadata.
Run after npm run build: python3 -m unittest discover -s tests -p test_product_offboarding.py
"""
import json
import re
from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.tags = []
        self.source = path.read_text()
        self.feed(self.source)
    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

class ProductOffboarding(unittest.TestCase):
    def test_only_current_products_have_purchase_links(self):
        page = Page(ROOT / 'dist/products/index.html')
        cards = [a for _, a in page.tags if 'data-catalog-item' in a]
        # T-261220-028: 앱 2(메모요·노래찾기) + 웹 서비스 3(첫이름·토정·모여요) + 공개 도구 8
        self.assertEqual(len(cards), 13)
        kinds = [card['data-kind'] for card in cards]
        self.assertEqual((kinds.count('app'), kinds.count('saas'), kinds.count('tool')), (2, 3, 8))
        retired = json.loads((ROOT / 'src/data/retired-products.json').read_text())
        self.assertEqual(len(retired), 27)  # T-261220-028: 내린 앱·미니앱 13개를 종료 목록에 더함
        self.assertIn('Jarvis Mac', [item['name'] for item in retired])
        sangho = [item for item in retired if item['name'].startswith('한장상호')]
        self.assertEqual([(item['kind'], item['status'], item['date']) for item in sangho], [('saas', '서비스 종료', '2026-11-29')])
        search = ' '.join(card['data-search'] for card in cards)
        self.assertIn('메모요', search)
        self.assertNotIn('나눠요', search)
        for stale in ['더치페이 계산기', '다크 테마']:
            self.assertNotIn(stale, search)
        self.assertNotIn('첫이름 — AI 사주 작명', [item['name'] for item in retired])
        cheotireum = [card for card in cards if card.get('data-product-id') == 'cheotireum']
        self.assertEqual(len(cheotireum), 1)
        self.assertEqual(cheotireum[0]['data-kind'], 'saas')
        self.assertIn('첫이름', cheotireum[0]['data-search'])
        active_html = re.search(r'<article\b[^>]*data-product-id="cheotireum"[\s\S]*?</article>', page.source).group()
        self.assertIn('src="https://kangdaejong.com/brand/products/cheotireum.webp"', active_html)
        self.assertIn('srcset="https://kangdaejong.com/brand/products/cheotireum.webp, https://kangdaejong.com/brand/products/cheotireum@2x.webp 2x"', active_html)
        for url in ['https://cheotireum.kangdaejong.com/',
                    'https://cheotireum.kangdaejong.com/sample-report',
                    'https://cheotireum.kangdaejong.com/hanja-check']:
            self.assertIn(f'href="{url}"', active_html)
        for item in retired:
            self.assertIn(item['name'], page.source)
            self.assertFalse(any(item['name'] in card['data-search'] for card in cards))
        urls = [a.get('href', '') for tag, a in page.tags if tag == 'a']
        for obsolete in ['com.ssamssae.hankeup', 'id6765536777', 'id6766556759',
                         'id6766077265',
                         'hanjang.kangdaejong.com', 'taekil.kangdaejong.com', 'sangho.kangdaejong.com', 'kmong.com',
                         'github.com/ssamssae/jarvis-mac']:
            self.assertFalse(any(obsolete in url for url in urls), obsolete)

    def test_miniapps_and_web_tools_match_company_home(self):
        # T-261220-028: 회사 목록 live — 토스 미니앱은 1개(T-261222-039 부터 올인원 앱 「듬뿍」), 무료 웹 도구 8곳.
        page = Page(ROOT / 'dist/products/index.html')
        miniapps = re.search(r'<section\b[^>]*id="toss-miniapps"[\s\S]*?</section>', page.source).group()
        self.assertEqual(len(re.findall(r'href="https://tossminiapp\.com/d/[a-z0-9-]+"', miniapps)), 1)
        self.assertIn('href="https://tossminiapp.com/d/terran"', miniapps)
        # T-261223-046: 앱 이름은 「듬뿍」, 주소의 terran 은 그대로 둔다.
        self.assertIn('듬뿍', miniapps)
        self.assertNotIn('테란', miniapps)
        self.assertNotIn('mun-yeon-yakguk', page.source)
        self.assertNotIn('data-catalog-item', miniapps)
        tools = re.search(r'<section\b[^>]*id="web-tools"[\s\S]*?</section>', page.source).group()
        for host in ['yeonmal', 'toejik', 'calendar', 'jibang', 'docbox', 'talkyear']:
            self.assertIn(f'href="https://{host}.kangdaejong.com/?src=kdj-tools"', tools)
        self.assertIn('href="https://kangdaejong.com/alba/?src=kdj-tools"', tools)
        self.assertIn('href="https://terran.kangdaejong.com/yakguk/?src=kdj-tools"', tools)

    def test_work_summary_counts_the_restored_web_service(self):
        page = Page(ROOT / 'dist/work/index.html')
        # T-261222-102: 첫 화면의 제품 숫자 줄은 회사 홈과 겹치고 자주 낡아(모바일 앱 2·전자책 0) 뺐다. 다시 생기지 않게 본다.
        self.assertNotIn('studio-strip', page.source)
        products = Page(ROOT / 'dist/work/products/index.html')
        self.assertTrue(any(a.get('data-product-id') == 'cheotireum' and a.get('data-kind') == 'saas'
                            for _, a in products.tags))

    def test_share_image_is_unique_and_versioned(self):
        for route in ['products', 'timeline.html', 'ai-glossary.html', 'habits.html', 'jarvis']:
            with self.subTest(route=route):
                page = Page(ROOT / 'dist' / route / 'index.html')
                for key in ['og:image', 'twitter:image']:
                    images = [a['content'] for tag, a in page.tags if tag == 'meta'
                              and (a.get('property') == key or a.get('name') == key)]
                    # T-261027-001: 회사홈 manifest 지문이 붙은 공용 카드 하나(정확한 지문 대조는 verify-og-images).
                    self.assertEqual(len(images), 1)
                    self.assertRegex(images[0], r'^https://kangdaejong\.com/brand/current/social\.png\?v=[0-9a-f]{16}$')

if __name__ == '__main__':
    unittest.main()
