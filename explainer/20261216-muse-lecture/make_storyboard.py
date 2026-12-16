import json
C=["가입과 연결","첫 작업 맡기기","매일 알아서 받기"]
S=[]
HOLD={"practice":14,"demo":16,"result":14}
def sc(beat,tpl,narr,on,**kw):
    d={"id":f"s{len(S)+1:02d}","beat":beat,"template":tpl,"narration":narr,"on_screen":on}
    if tpl=="T08" and beat in HOLD: d["min_duration"]=HOLD[beat]
    if tpl=="T09": d["min_duration"]=12
    d.update(kw); S.append(d)
def rec(rid,title,ph,cap=None,hl=None,**kw):
    # 녹화 장면은 따라 할 시간을 줌
    o={"title":title,"placeholder":f"{rid} · {ph}","rec":rid}
    if cap:o["caption"]=cap
    if hl:o["highlight"]=hl
    return o
sc("hook","T01","",{"logo_text":"M","title":"메타 뮤즈 처음 시작하기","date":"10분 따라하기"},min_duration=3,bgm_boost=True,planned_clip="Motion Reel 오프닝 3초로 교체")
sc("hook","T08","매일 아침 여덟 시, 휴대폰으로 이런 알림이 옵니다. 찜해 둔 상품 가격을 뮤즈가 대신 확인하고, 내려간 게 있으면 표로 정리해서 알려 주는 거예요.",rec("R-07","Muse","예약 작업 결과 화면","매일 아침 자동으로 오는 가격 알림","자동으로"))
sc("hook","T03","오늘은 이걸 처음부터 끝까지, 화면을 그대로 따라 하면서 직접 만들어 보겠습니다.",{"badge":"TODAY","text":"10분 따라 하면 나만의 AI 비서 완성","highlight":"나만의 AI 비서"})
sc("objective","T05","이번 강의를 마치면 세 가지를 할 수 있어요. 뮤즈에 가입해서 컴퓨터와 휴대폰을 연결하고, 첫 작업을 맡겨 보고, 매일 정해진 시간에 결과를 받는 예약 작업까지 만듭니다.",{"items":[{"icon":"user","label":"가입·연결"},{"icon":"spark","label":"첫 작업 맡기기"},{"icon":"clock","label":"매일 받기"}],"dark_last":True})
sc("prereq","T13","준비물은 네 가지예요. 뮤즈에 가입할 계정, 컴퓨터의 크롬 브라우저, 휴대폰 앱, 그리고 기본 무료 요금제면 충분합니다.",{"title":"준비물","columns":4,"logos":[{"label":"가입할 계정"},{"label":"PC 크롬"},{"label":"휴대폰 앱"},{"label":"무료 요금제"}]})
sc("background","T06","지금까지 AI에게 여행 계획을 물어보면 추천은 잘 해 줬죠. 그런데 가격을 확인하고 예약이 되는지 보는 건 결국 제 몫이었어요.",{"text":"추천은 받았는데, 확인은 또 내가","highlight":"또 내가","who":"지금까지의 AI"})
sc("differentiator","T10","뮤즈는 여기서 다릅니다. 가입하면 클라우드 안에 나만의 컴퓨터가 하나 생기고, 뮤즈가 그 컴퓨터로 직접 사이트에 들어가서 검색하고 비교하고 정리까지 해요.",{"nodes":[{"icon":"user","label":"나의 요청"},{"icon":"spark","label":"뮤즈"},{"icon":"cloud","label":"나만의 클라우드 컴퓨터"},{"icon":"doc","label":"정리된 결과"}]})
sc("differentiator","T12","그래서 앱을 닫거나 컴퓨터를 꺼도 일은 계속됩니다. 다 끝났거나 제 확인이 필요할 때만 알림을 보내요.",{"icon":"cloud","caption":"앱을 꺼도 계속 일하는 비서","highlight":"계속 일하는"})
sc("chapter_card","T16","",{"index":1,"title":C[0],"contents":C},chapter=1,min_duration=2.5,bgm_boost=True)
sc("practice","T08","먼저 가입부터 해 볼게요. 검색창에 메타 뮤즈를 검색해서 공식 사이트로 들어가면, 첫 화면에 로그인 버튼이 보입니다. 영상을 잠시 멈추고 같이 들어가 보세요.",rec("R-01","Muse","첫 페이지 → 로그인 버튼","STEP 1  공식 사이트에서 로그인","로그인"),chapter=1)
sc("practice","T05","가입은 휴대폰 번호나 이메일로 할 수 있고, 인스타그램이나 페이스북 계정으로도 바로 시작할 수 있어요. 편한 방법을 고르시면 됩니다.",{"items":[{"icon":"phone","label":"휴대폰 번호"},{"icon":"mail","label":"이메일"},{"icon":"user","label":"SNS 계정"}]},chapter=1)
sc("practice","T08","로그인하면 이런 화면이 나옵니다. 가운데가 뮤즈에게 일을 맡기는 채팅 입력창이고, 뮤즈가 일을 시작하면 작업 화면이 열려서 무엇을 하고 있는지 그대로 볼 수 있어요.",rec("R-02","Muse","첫 화면 · 입력창 · 작업 화면","가운데 입력창에 일을 맡겨요","입력창"),chapter=1)
sc("practice","T08","왼쪽 메뉴에서는 두 곳만 기억해 두세요. 만든 결과물과 앱이 모이는 라이브러리, 그리고 반복 작업을 관리하는 예약된 작업입니다. 오늘 둘 다 써 볼 거예요.",rec("R-02","Muse","메뉴 · 라이브러리 · 예약된 작업","라이브러리와 예약된 작업","예약된 작업"),chapter=1)
sc("practice","T08","설정에서는 남은 사용량을 확인할 수 있어요. 기본 무료 용량이 넉넉한 편이라 오늘 내용은 무료로 따라 하실 수 있습니다.",rec("R-02","Muse","설정 · 사용량 화면","남은 사용량은 설정에서","사용량"),chapter=1)
sc("practice","T12","휴대폰에서도 써 볼게요. 앱스토어나 플레이스토어에서 뮤즈를 검색해 설치하고, 같은 계정으로 로그인하면 됩니다.",{"icon":"phone","caption":"같은 계정으로 휴대폰 앱 로그인","highlight":"같은 계정","phone_shot":"R-03 폰 스크린샷으로 교체 가능"},chapter=1)
sc("checkpoint","T03","컴퓨터에서 보낸 대화가 휴대폰에도 똑같이 보이면 성공이에요. 이제 어디서든 일을 맡길 수 있습니다.",{"badge":"CHECK","text":"PC 대화가 폰에도 보이면 성공","highlight":"성공"},chapter=1)
sc("chapter_card","T16","",{"index":2,"title":C[1],"contents":C},chapter=2,min_duration=2.5,bgm_boost=True)
sc("prompt","T10","일을 맡길 때는 네 가지만 넣으면 됩니다. 무엇을, 어디서, 어떤 조건으로, 어떤 형태로 받을지요.",{"nodes":[{"icon":"search","label":"무엇을"},{"icon":"pin","label":"어디서"},{"icon":"check","label":"어떤 조건"},{"icon":"doc","label":"결과 형태"}]},chapter=2)
sc("prompt","T09","예를 들어 이렇게요. 올리브영과 무신사에서, 2만 원 이하 핸드크림 중 후기가 많은 상품을 3개씩 찾아서, 정가와 할인가, 링크를 표로 정리해 줘.",{"app":"Muse","prompt":"올리브영과 무신사에서 2만 원 이하 핸드크림 중 후기 많은 상품 3개씩, 정가·할인가·링크를 표로 정리해줘","reply":"두 사이트에서 찾아서 표로 정리할게요.","side_cards":[{"icon":"search","label":"올리브영 · 무신사"},{"icon":"doc","label":"표로 정리"}]},chapter=2)
sc("demo","T08","보내면 작업 화면이 열려요. 뮤즈가 사이트에 들어가서 검색어를 넣고, 가격 순으로 정렬하고, 후기 수를 확인하는 과정이 그대로 보입니다. 사람이 하던 클릭을 대신 하는 거죠.",rec("R-04","Muse","작업 화면 (사이트 탐색)","STEP 2  뮤즈가 직접 검색하고 비교","직접"),chapter=2,min_duration=14)
sc("result","T08","잠시 기다리면 결과가 표로 정리돼 나옵니다. 정가와 할인가가 나란히 있어서 어디가 더 싼지 한눈에 보이죠.",rec("R-04","Muse","결과 표","정가와 할인가를 한눈에","한눈에"),chapter=2)
sc("prompt","T09","결과가 마음에 들지 않으면 처음부터 다시 쓸 필요 없어요. 같은 대화에 이어서 말하면 됩니다. 할인율이 큰 순서로 다시 정렬하고, 품절된 상품은 빼 달라고 해 볼게요.",{"app":"Muse","prompt":"할인율이 큰 순서로 다시 정렬하고, 품절 상품은 빼줘","reply":"할인율 순으로 다시 정리했어요. 품절 1개를 뺐어요.","side_cards":[{"icon":"chart","label":"할인율 순 정렬"},{"icon":"x","label":"품절 제외"}]},chapter=2)
sc("tip","T03","이렇게 이어서 고쳐 달라고 하는 게, 처음부터 완벽한 문장을 쓰려는 것보다 훨씬 빠릅니다.",{"badge":"TIP","text":"한 번에 완벽하게보다, 이어서 고치기","highlight":"이어서 고치기"},chapter=2)
sc("demo","T08","그런데 내 쿠폰을 적용한 가격처럼 로그인이 필요한 정보는, 뮤즈의 클라우드 컴퓨터에서는 볼 수 없어요. 이럴 때 뮤즈가 크롬 확장 프로그램을 안내해 줍니다.",rec("R-05","Muse","크롬 확장 안내","로그인이 필요하면 크롬 확장","크롬 확장"),chapter=2)
sc("demo","T08","크롬 확장을 설치하면, 내 크롬에 이미 로그인된 사이트에서 뮤즈가 직접 작업할 수 있어요. 오른쪽 사이드 패널에서 바로 뮤즈를 열 수 있습니다.",rec("R-05","Chrome","확장 설치 · 사이드 패널","사이드 패널에서 바로 실행","사이드 패널"),chapter=2)
sc("caution","T07","여기서 하나 주의하세요. 평소 쓰는 크롬에는 은행이나 메일처럼 중요한 사이트가 다 로그인돼 있죠. 뮤즈 전용 크롬 프로필을 따로 만들고, 필요한 쇼핑몰만 로그인해 두는 게 안전합니다.",{"left":{"title":"평소 쓰는 크롬","lines":["모든 사이트 로그인","은행·메일까지 노출"]},"right":{"title":"뮤즈 전용 프로필","lines":["필요한 사이트만","나머지는 로그아웃"]}},chapter=2)
sc("checkpoint","T03","결과 표가 나오고, 작업 화면에서 뮤즈가 사이트를 돌아다니는 모습을 봤다면 두 번째 단계도 성공입니다.",{"badge":"CHECK","text":"결과 표가 나오면 성공","highlight":"성공"},chapter=2)
sc("chapter_card","T16","",{"index":3,"title":C[2],"contents":C},chapter=3,min_duration=2.5,bgm_boost=True)
sc("problem","T06","그런데 핸드크림을 지금 당장 살 건 아니에요. 가격이 내려가면 사고 싶은데, 그걸 확인하려고 매일 다시 물어봐야 할까요?",{"text":"가격 내렸나, 매일 또 물어봐야 하나?","highlight":"매일 또","who":"내일 아침의 나"},chapter=3)
sc("prompt","T09","아니요. 한 번만 이렇게 말하면 됩니다. 방금 비교한 가격을 매일 아침 8시에 다시 확인해서, 내려간 상품이 있으면 알려 줘. 변동이 없으면 변동 없음이라고만 알려 줘.",{"app":"Muse","prompt":"방금 비교한 가격을 매일 아침 8시에 다시 확인해서, 내려가면 알려줘. 변동 없으면 '변동 없음'이라고만","reply":"매일 오전 8시 작업을 예약했어요.","side_cards":[{"icon":"clock","label":"매일 08:00 자동 실행"},{"icon":"bell","label":"휴대폰으로 알림"}]},chapter=3)
sc("demo","T08","뮤즈가 예약을 마쳤다고 답하면, 왼쪽의 예약된 작업을 눌러 보세요. 방금 만든 작업이 목록에 들어와 있습니다.",rec("R-06","Muse","예약 완료 → 예약된 작업 목록","STEP 3  예약된 작업에서 확인","예약된 작업"),chapter=3)
sc("demo","T08","작업을 열면 켜고 끄는 스위치와 실행 주기가 보여요. 주기는 하루 한 번으로 두세요. 자주 돌릴수록 사용량이 빨리 줄어듭니다.",rec("R-06","Muse","주기 설정 화면","주기는 하루 한 번","하루 한 번"),chapter=3)
sc("demo","T08","내일 아침까지 기다릴 필요는 없어요. 지금 한 번 실행해 달라고 하면 바로 결과를 볼 수 있습니다. 이 결과가 내일부터 매일 아침 휴대폰으로 와요.",rec("R-07","Muse","즉시 실행 결과","지금 한 번 실행해서 미리 확인","미리 확인"),chapter=3)
sc("tip","T07","예약 작업이 더 필요 없어지면 목록에서 스위치를 끄면 되고, 완전히 없애려면 삭제하면 됩니다. 쓰지 않는 예약을 켜 두면 사용량만 줄어드니 가끔 정리해 주세요.",{"left":{"title":"켜 두기만","lines":["안 쓰는 예약도 계속 실행"]},"right":{"title":"가끔 정리","lines":["끄기 또는 삭제"]}},chapter=3)
sc("checkpoint","T03","예약된 작업 목록에 작업이 보이고, 실행 결과까지 받았다면 성공입니다.",{"badge":"CHECK","text":"예약 목록 + 실행 결과가 보이면 성공","highlight":"성공"},chapter=3)
sc("demo","T08","같은 방법으로 메일도 맡길 수 있어요. 연결 메뉴에서 지메일을 고르고, 구글 계정으로 로그인한 뒤 권한을 허용하면 연결됩니다.",rec("R-08","Muse","연결 메뉴 → Gmail","STEP 4  지메일 연결","지메일"),chapter=3)
sc("prompt","T09","그리고 이렇게 요청해 보세요. 지난 7일 동안 받은 메일 중 답장해야 할 메일을 골라서 답장 초안을 써 줘. 보내지는 말고 초안만 보여 줘.",{"app":"Muse","prompt":"지난 7일 메일 중 답장해야 할 메일을 골라 답장 초안을 써줘. 보내지 말고 초안만","reply":"답장이 필요한 메일 3개와 초안을 정리했어요.","side_cards":[{"icon":"mail","label":"답장할 메일 선별"},{"icon":"doc","label":"초안까지만"}]},chapter=3)
sc("result","T08","답장이 필요한 메일과 초안이 정리돼 나옵니다. 확인하고 고쳐서 보내는 건 직접 하세요. 메일은 한 번 보내면 되돌릴 수 없으니까요.",rec("R-08","Muse","답장 초안 결과 (메일 주소 흐림)","보내기는 내가 직접","직접"),chapter=3)
sc("demo","T08","마지막은 보너스입니다. 라이브러리에서 스페이스를 만들면 나만 쓰는 작은 앱을 만들 수 있어요. 운동 기록 앱을 만들어 달라고 해 볼게요.",rec("R-09","Muse","라이브러리 → 스페이스 만들기","STEP 5  스페이스로 나만의 앱","나만의 앱"),chapter=3)
sc("result","T08","걷기 30분, 헬스 45분, 요가 20분을 입력하면, 이번 주 운동 시간이 종류별 막대그래프로 바로 그려집니다. 휴대폰 앱에서도 똑같이 기록할 수 있어요.",rec("R-09","Muse","운동 기록 입력 → 그래프","입력하면 바로 그래프","바로 그래프"),chapter=3)
sc("caution","T07","이제 처음 쓸 때 자주 하는 실수 네 가지를 짚어 볼게요. 첫째, 결제나 메일 발송까지 전부 맡기는 것. 되돌릴 수 없는 일은 마지막 확인을 꼭 직접 하세요.",{"left":{"title":"전부 맡기기","lines":["결제·발송까지 자동"]},"right":{"title":"마지막은 내가","lines":["직전 화면에서 확인"]}})
sc("caution","T07","둘째, 평소 쓰는 크롬에 확장을 설치하는 것. 뮤즈 전용 프로필을 쓰세요.",{"left":{"title":"평소 크롬","lines":["중요 사이트 노출"]},"right":{"title":"전용 프로필","lines":["필요한 사이트만"]}})
sc("caution","T07","셋째, 예약 주기를 너무 짧게 잡는 것. 한 시간마다보다 하루 한 번이면 충분하고 사용량도 아낄 수 있어요.",{"left":{"title":"1시간마다","lines":["사용량 빠르게 소진"]},"right":{"title":"하루 1번","lines":["충분하고 절약"]}})
sc("caution","T07","넷째, 소식을 요약하게 할 때는 새 소식이 없으면 없다고 말해 달라고 꼭 덧붙이세요. 그래야 빈칸을 채우려고 지어낸 내용이 나오지 않아요.",{"left":{"title":"요약해줘","lines":["없는 내용을 지어냄"]},"right":{"title":"없으면 없다고","lines":["정확한 결과만"]}})
sc("recap","T05","오늘 배운 걸 정리하면, 가입하고 컴퓨터와 휴대폰을 연결했고, 네 가지 공식으로 첫 작업을 맡겼고, 예약 작업으로 매일 결과를 받게 만들었습니다.",{"items":[{"icon":"check","label":"가입·연결"},{"icon":"check","label":"첫 작업"},{"icon":"check","label":"예약 작업"}],"dark_last":True})
sc("assignment","T03","실습 과제입니다. 매일 확인하는 일 하나를 골라 예약 작업을 만들어 보세요. 가격이든 뉴스든 일정이든 좋아요. 내일 아침 알림이 오면 성공입니다.",{"badge":"과제","text":"매일 하는 확인 하나를 예약 작업으로","highlight":"예약 작업"})
sc("assignment","T03","다음 강의에서는 맥 앱과 원격 제어로, 뮤즈를 내 컴퓨터까지 넓히는 중급 활용법을 다룰게요.",{"badge":"NEXT","text":"다음 강의: 뮤즈를 내 컴퓨터까지","highlight":"내 컴퓨터까지"})
sc("outro","T04","오늘 쓴 요청 문장은 설명란에 모두 적어 두겠습니다. 끝까지 따라와 주셔서 감사합니다.",{"text":"요청 문장은 설명란에 모두 있어요","channel":""},planned_clip="끝에 Motion Reel 엔딩 3초 추가")
sb={"meta":{"title":"메타 뮤즈 처음 시작하기 — 10분 따라하기","topic":"Meta Muse 입문 사용법","core_message":"한 번 말해 두면 매일 알아서 확인해 주는 AI 비서","structure":"lecture","presenter_mode":"faceless","theme":"light","target_minutes":10,"voice_id":"375a3398-e3b4-4f91-845d-42181e352899","bgm_volume":0.12,"bgm_boost_volume":0.45},
 "chapters":[{"index":i+1,"title":t} for i,t in enumerate(C)],"scenes":S}
P='/home/user/Movie/explainer/20261216-muse-lecture/'
json.dump(sb,open(P+'storyboard.json','w'),ensure_ascii=False,indent=1)
# estimate
tot=0
for s in S:
    est=len(s['narration'])*0.11+(0.5 if s['narration'] else 0)
    d=max(s.get('min_duration',0),est,1.5); tot+=d
print(len(S),'scenes, est',round(tot/60,2),'min, chars',sum(len(s['narration']) for s in S))
# script.md
L=["# 대본 — 메타 뮤즈 처음 시작하기 (10분 따라하기)","","| 장면 | 챕터 | 화면 | 나레이션 |","|---|---|---|---|"]
names={"T01":"타이틀","T03":"큰 문장","T04":"아웃트로","T05":"번호 카드","T06":"말풍선","T07":"✕/✓ 비교","T08":"녹화 화면","T09":"폰 채팅","T10":"흐름도","T12":"아이콘","T13":"타일","T16":"챕터 카드"}
for s in S:
    scr=names[s['template']]+(f" `{s['on_screen'].get('rec')}`" if s['on_screen'].get('rec') else '')
    L.append(f"| {s['id']} | {s.get('chapter','')} | {scr} | {s['narration'] or '(음악)'} |")
open(P+'script.md','w').write('\n'.join(L)+'\n')
