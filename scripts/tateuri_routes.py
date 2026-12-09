"""Regenerate the reviewed TATEURI links without changing editorial article bodies."""
import json,re
from pathlib import Path
from html import escape
from urllib.parse import urlencode
ROOT=Path(__file__).resolve().parents[1]
CONFIG=json.loads((ROOT/'data/tateuri-routes.json').read_text(encoding='utf-8'))
START='<!-- TATEURI-ROUTE:START -->'
END='<!-- TATEURI-ROUTE:END -->'
CSS=""".tateuri-route{box-sizing:border-box;max-width:1100px;margin:28px auto;padding:clamp(20px,3vw,32px);border:1px solid #c9d8cf;border-left:5px solid #1a6650;border-radius:14px;background:#f2f7f2;color:#163e31;text-align:left;font-family:inherit;line-height:1.8}.tateuri-route *{box-sizing:border-box}.tateuri-route .tr-brand{font-size:14px;font-weight:700;letter-spacing:.06em;color:#286047;margin:0 0 8px}.tateuri-route h3{font-size:clamp(21px,3vw,28px);line-height:1.55;color:#163e31;margin:0 0 12px;padding:0;border:0}.tateuri-route p{margin:0 0 14px;color:#344c40}.tateuri-route .tr-actions{display:flex;flex-wrap:wrap;gap:10px}.tateuri-route a{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 16px;border:1px solid #21654d;border-radius:8px;background:white;color:#174a36;font-weight:700;text-decoration:none;overflow-wrap:anywhere}.tateuri-route a.tr-primary{background:#185941;color:white}.tateuri-route a:hover{text-decoration:underline}.tateuri-route a:focus-visible{outline:3px solid #b97320;outline-offset:3px}.tateuri-route .tr-nearby{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.tateuri-route .tr-nearby a{font-size:14px;background:transparent;border:0;text-decoration:underline;padding:5px 10px}.tateuri-route p.tr-note{font-size:12px;color:#506458;margin:14px 0 0}@media(max-width:600px){.tateuri-route{margin:22px 12px;padding:18px}.tateuri-route .tr-actions{display:grid;grid-template-columns:1fr}.tateuri-route .tr-actions a{width:100%}}"""
def block(placement):
    city=CONFIG['city']
    def url(path,area=city,**extra):
        query={'city':area,**extra} if area else dict(extra)
        return escape('https://tateuri.atawi.link'+path+'?'+urlencode({**query,'utm_source':CONFIG['source'],'utm_medium':'referral','utm_campaign':'local_housing','utm_content':placement}),quote=True)
    # Purchase-condition shortcuts matched to each blog's readers (no second guide block).
    conditions={
        '磐田市':[(url('/iwata/2000man/',None),'磐田市の2,000万円台の建売を見る'),(url('/search/','磐田市',maxPrice='30000000',theme='hiraya'),'磐田市の3,000万円以下の平屋を見る')],
        '森町':[(url('/search/','袋井市',maxPrice='30000000',theme='hiraya'),'袋井市の3,000万円以下の平屋を見る'),(url('/search/','磐田市',maxPrice='30000000',theme='hiraya'),'磐田市の3,000万円以下の平屋を見る')],
    }.get(city,[])+[(url('/guide/costs/',None),'入居までにかかる費用を見る')]
    return START+'<style>'+CSS+'</style><aside class="tateuri-route" aria-label="新築の住まい探し"><p class="tr-brand">TATEURI 建売 / 富士ヶ丘サービス</p><h3>'+city+'で、新築の暮らしを考え始めたら。</h3><p>販売中の新築分譲住宅を、価格・間取り・入居総額の目安で比較できます。気になる号棟は個別ページから見学を相談。まだ時期が決まっていない方は、希望条件に合う新着・値下げをLINEで受け取れます。</p><div class="tr-actions"><a class="tr-primary" href="'+url('/search/')+'" data-track-click="tateuri_property_click">'+city+'の新築を探す</a><a href="'+url('/notifications/')+'" data-track-click="tateuri_conditions_click">希望条件を登録してLINEで受け取る</a></div><nav class="tr-nearby" aria-label="近隣の新築を探す">'+''.join('<a href="'+url('/search/',c)+'">'+c+'も見る</a>' for c in ['磐田市','袋井市','森町'] if c!=city)+'</nav><nav class="tr-nearby tr-conditions" aria-label="条件から探す">'+''.join('<a href="'+h+'" data-track-click="tateuri_condition_click">'+t+'</a>' for h,t in conditions)+'</nav><p class="tr-note">本サイト運営会社・富士ヶ丘サービス株式会社の住宅購入サービスです。自治体の窓口ではありません。掲載がない地域も希望条件を登録できます。LINEの登録文を送信し、「登録しました」の返信で登録完了です。</p></aside>'+END
def clean(text):return re.sub(re.escape(START)+'.*?'+re.escape(END),'',text,flags=re.S)
def save(path,text):
    before=path.read_text(encoding='utf-8-sig')
    if before!=text:path.write_text(text,encoding='utf-8',newline='\n');return 1
    return 0
def apply():
    changed=0
    part=ROOT/'parts/community-links.html'
    content=block('home')+clean(part.read_text(encoding='utf-8-sig'))
    changed+=save(part,content)
    home=ROOT/'index.html'
    src=home.read_text(encoding='utf-8-sig')
    pattern=r'<!-- PART:community-links:START -->.*?<!-- PART:community-links:END -->'
    assert re.search(pattern,src,re.S),'Missing home source marker'
    src=re.sub(pattern,lambda m:'<!-- PART:community-links:START -->'+content.strip()+'<!-- PART:community-links:END -->',src,flags=re.S)
    changed+=save(home,src)
    index=ROOT/'blog/index.html'
    src=clean(index.read_text(encoding='utf-8-sig'))
    marker='<ul class="post-list"'
    assert marker in src,'Missing article list'
    src=src.replace(marker,block('blog_index')+marker,1)
    changed+=save(index,src)
    for rel in CONFIG['pages']:
        path=ROOT/rel
        src=clean(path.read_text(encoding='utf-8-sig'))
        assert '</main>' in src,rel
        anchor='<!-- GROWTH-BUY:START -->' if '<!-- GROWTH-BUY:START -->' in src else '</main>'
        src=src.replace(anchor,block('housing_article')+anchor,1)
        changed+=save(path,src)
    print('TATEURI routes:',changed,'changed;',len(CONFIG['pages'])+2,'public pages')
    return changed
if __name__=='__main__':apply()
