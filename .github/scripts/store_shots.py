# Capturas de ecrã da app apostamelhor (versão completa, como na app nativa) para a ficha da Google Play.
import sys, time
from playwright.sync_api import sync_playwright
OUT = sys.argv[1]
URL = 'https://apostamelhor.pt/app?origem=app&loja=0'
TABS = [None, 'Jogos', 'Aposta do dia', 'Bónus', 'Escola', 'Odds']
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 432, 'height': 768}, device_scale_factor=2.5, is_mobile=True, has_touch=True, locale='pt-PT', timezone_id='Europe/Lisbon',
                        user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36')
    pg = ctx.new_page()
    pg.goto(URL, wait_until='networkidle', timeout=60000)
    time.sleep(4)
    for t in ['Recusar']:
        try: pg.get_by_role('button', name=t).first.click(timeout=2000)
        except Exception: pass
    n = 0
    for tab in TABS:
        if tab:
            try:
                pg.get_by_text(tab, exact=True).last.click(timeout=4000)
            except Exception as e:
                print('sem separador', tab, e); continue
            time.sleep(4)
        pg.evaluate('window.scrollTo(0,0)')
        n += 1
        pg.screenshot(path=f'{OUT}/am-shot{n}.png')
        print('captura', n, tab)
    b.close()
