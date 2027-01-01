// 게임 데이터: 밸런스를 바꾸려면 이 파일만 고치면 됩니다.
(function (root) {
  const D = {};
  // grow: 다 자라는 시간(초), eco: 수확할 때 바다에 주는 영향(+ 회복 / - 부담), shell: 껍데기 부산물
  D.species = {
    miyeok:  { name: '미역',   lv: 1,  grow: 20,  price: 4,   yield: 2, eco: 2,   shell: 0, algae: 1, desc: '홀씨가 퍼지며 바다숲을 되살려요.' },
    sora:    { name: '뿔소라', lv: 1,  grow: 45,  price: 14,  yield: 1, eco: -3,  shell: 1, desc: '해조류를 먹고 자라요. 껍데기가 남아요.' },
    tot:     { name: '톳',     lv: 2,  grow: 60,  price: 10,  yield: 2, eco: 6,   shell: 0, algae: 1, desc: '얕은 바위를 덮어 어린 생물의 집이 돼요.' },
    seonggae:{ name: '성게',   lv: 3,  grow: 90,  price: 32,  yield: 1, eco: 2,   shell: 1, desc: '너무 많으면 바다숲을 갉아먹어요. 솎아내면 이로워요.' },
    jeonbok: { name: '전복',   lv: 4,  grow: 180, price: 85,  yield: 1, eco: -12, shell: 2, desc: '바다의 귀한 손님. 과하게 따면 바다가 지쳐요.' },
    haesam:  { name: '해삼',   lv: 5,  grow: 300, price: 130, yield: 1, eco: -12, shell: 0, desc: '바닥의 찌꺼기를 먹는 바다 청소부예요.' },
    muneo:   { name: '문어',   lv: 6,  grow: 480, price: 230, yield: 1, eco: -30, shell: 0, desc: '건강한 바다에만 터를 잡는 똑똑한 사냥꾼.' },
    gamtae:  { name: '감태',   lv: 7, grow: 600, price: 90,  yield: 3, eco: 50,  shell: 0, algae: 1, desc: '제주 바다숲의 기둥. 회복 효과가 가장 커요.' },
    bomal:   { name: '보말',   lv: 8,  grow: 40,  price: 18,  yield: 2, eco: -2,  shell: 1, desc: '갯바위에 다닥다닥 붙은 바다 고둥이에요.' },
    obunjagi:{ name: '오분자기', lv: 10, grow: 150, price: 95, yield: 1, eco: -8,  shell: 1, desc: '전복을 닮은 제주 명물. 뚝배기로 유명해요.' },
    umu:     { name: '우뭇가사리', lv: 12, grow: 90, price: 24, yield: 2, eco: 9,   shell: 0, algae: 1, desc: '말려서 시원한 우무를 만드는 붉은 해초예요.' },
    geobuk:  { name: '거북손', lv: 14, grow: 200, price: 120, yield: 1, eco: -9,  shell: 1, desc: '바위틈에 모여 사는, 거북 손을 닮은 바다 식구예요.' },
  };
  D.goods = {
    shell:   { name: '조개껍데기', price: 3 },
    gyul:    { name: '감귤', price: 9 },
    pork:    { name: '제주 흑돼지', price: 48 },
    ade:     { name: '감귤 에이드', price: 82 },
    tart:    { name: '감귤 타르트', price: 150 },
    gui:     { name: '뿔소라구이', price: 66 },
    gyulcha: { name: '감귤차', price: 58 },
    dried:   { name: '말린 미역', price: 22 },
    guk:     { name: '성게미역국', price: 78 },
    juk:     { name: '전복죽', price: 250 },
    bibim:   { name: '톳 비빔밥', price: 58 },
    sukhoe:  { name: '문어숙회', price: 420 },
    reef:    { name: '인공어초', price: 40 },
    feed:    { name: '바다비료', price: 30 },
    jagae:   { name: '자개함', price: 165 },
  };
  D.buildings = {
    bulteok: { name: '불턱', desc: '해녀들이 불을 쬐며 쉬는 곳', w: 2, start: 1 },
    store:   { name: '창고', desc: '해산물을 보관해요', w: 2, start: 1 },
    market:  { name: '어시장', desc: '무엇이든 끝없이 사 줘요', w: 2, start: 1 },
    dry:     { name: '건조장', desc: '해풍에 해조류를 말려요', w: 2, lv: 2, cost: 120, recipes: ['dried'] },
    kitchen: { name: '해녀의 집', desc: '갓 잡은 해산물로 요리해요', w: 2, lv: 3, cost: 450, recipes: ['bibim', 'gui', 'guk', 'gyulcha', 'juk', 'sukhoe'] },
    hoe:     { name: '해녀 횟집', desc: '해녀가 바로 회를 떠 손님에게 내요', w: 2, lv: 2, cost: 150 },
    pigs:    { name: '흑돼지 돌담우리', desc: '제주 흑돼지가 뛰어놀아요', w: 2, lv: 3, cost: 320 },
    minbak:  { name: '올레 민박', desc: '올레꾼이 묵고 숙박비를 내요', w: 2, lv: 3, cost: 400 },
    cafe:    { name: '돌담 카페', desc: '바다를 보며 감귤 디저트를 내요', w: 2, lv: 5, cost: 900, recipes: ['ade', 'tart'] },
    craft:   { name: '패각 공방', desc: '껍데기를 바다로 돌려보내요', w: 2, lv: 4, cost: 700, recipes: ['reef', 'feed', 'jagae'] },
  };
  D.recipes = {
    dried:  { in: { miyeok: 3 }, time: 30, lv: 2 },
    bibim:  { in: { tot: 3 }, time: 60, lv: 3 },
    gui:    { in: { sora: 3 }, time: 45, lv: 3 },
    ade:    { in: { gyul: 5 }, time: 60, lv: 5 },
    tart:   { in: { gyul: 8 }, time: 150, lv: 7 },
    gyulcha:{ in: { gyul: 4 }, time: 45, lv: 3 },
    guk:    { in: { seonggae: 1, miyeok: 3 }, time: 90, lv: 3 },
    juk:    { in: { jeonbok: 2, miyeok: 2 }, time: 180, lv: 5 },
    sukhoe: { in: { muneo: 1, tot: 3 }, time: 300, lv: 9 },
    reef:   { in: { shell: 6 }, time: 60, lv: 4 },
    feed:   { in: { shell: 3, miyeok: 3 }, time: 45, lv: 4 },
    jagae:  { in: { shell: 10, jeonbok: 1 }, time: 200, lv: 6 },
  };
  // 횟집 차림표: 손님이 주문하면 재료를 써서 회를 뜹니다. 값은 재료값의 HOE_MUL배
  D.HOE_MUL = 2.3; D.GYUL = { grow: 100, n: 4 };
  // 시간이 차면 눌러서 거두는 곳
  D.grow = { tangerine: { time: 100, item: 'gyul', n: 4, hang: 45 }, pigs: { time: 130, item: 'pork', n: 2 }, minbak: { time: 90 } };
  D.hoe = {
    hoe_sora:    { name: '뿔소라회', in: { sora: 2 }, lv: 1 },
    hoe_seonggae:{ name: '성게알 한 접시', in: { seonggae: 2 }, lv: 3 },
    hoe_pork:    { name: '흑돼지구이', in: { pork: 1 }, lv: 3, bld: 'pigs' },
    hoe_jeonbok: { name: '전복회', in: { jeonbok: 1 }, lv: 5 },
    hoe_haesam:  { name: '해삼 한 접시', in: { haesam: 1 }, lv: 7 },
    hoe_modum:   { name: '해녀 모둠회', in: { sora: 2, jeonbok: 1, seonggae: 1 }, lv: 6 },
    hoe_muneo:   { name: '돌문어 한 접시', in: { muneo: 1 }, lv: 9 },
  };
  D.guests = ['서울 관광객', '올레꾼', '갓 쓴 어르신', '꼬마 손님', '동네 삼춘'];
  // 해녀와 손님이 건네는 제주말 [제주말, 표준말]
  D.talk = [['혼저 옵서예', '어서 오세요'], ['폭싹 속았수다', '정말 수고하셨어요'], ['고맙수다', '고마워요'], ['바당이 곱닥허다', '바다가 곱다'], ['하영 잡았수다', '많이 잡았어요'], ['놀당 갑서', '놀다 가세요'], ['혼저 먹읍서', '어서 드세요'], ['요망지다', '야무지다']];
  // 해녀회 단계: 레벨이 오르면 동전을 들여 해녀회를 한 단계씩 키웁니다. 단계마다 불턱 옆에 새 모습(guild_N)이 생기고 해산물 값이 D.guildBonus만큼 오릅니다
  D.guildBonus = .04;
  D.guild = [
    { n: '불턱 모임', lv: 1, cost: 0, t: '돌담 불턱에 둘러앉아 불을 쬐며 물질을 의논해요.' },
    { n: '잠수회', lv: 4, cost: 300, add: '태왁 걸이', t: '마을 해녀들의 모임이에요. 물때와 금채기를 함께 정하고, 하군·중군·상군이 서로 이끌어 줘요.' },
    { n: '해녀 탈의장', lv: 8, cost: 1500, add: '돌집 탈의장', t: '불턱 곁에 옷을 갈아입고 몸을 녹이는 돌집이 생겼어요.' },
    { n: '해신당', lv: 13, cost: 6000, add: '돌탑과 오색 물색', t: '바닷가 당에서 물질의 안전과 바다의 풍요를 빌어요.' },
    { n: '해녀학교', lv: 19, cost: 20000, add: '해녀학교 간판', t: '새내기 해녀가 숨 참는 법과 물질을 배워요.' },
    { n: '해녀박물관', lv: 27, cost: 70000, add: '해녀상', t: '하도리에는 해녀의 삶과 도구를 모아 둔 해녀박물관이 있어요.' },
    { n: '유네스코 인류무형문화유산', lv: 36, cost: 250000, add: '오색 깃발과 기념 표석', t: '제주해녀문화는 2016년 유네스코 인류무형문화유산에 올랐어요.' },
  ];
  // 제주 이야기: 게임에 나오는 문화의 배경
  D.story = [
    ['diver_mulot', '제주해녀문화', '공기통 없이 숨을 참고 바다에 드는 물질과 공동체 문화예요. 2016년 유네스코 인류무형문화유산에 올랐어요.'],
    ['taewak', '숨비소리와 태왁', '물 위로 올라와 참았던 숨을 내쉬는 휘파람이 숨비소리, 가슴에 안고 쉬는 둥근 부표가 태왁이에요.'],
    ['bulteok', '불턱', '돌로 바람을 막고 불을 쬐며 옷을 갈아입던 자리예요. 물질을 배우고 마을 일을 의논했어요.'],
    ['fest_spring', '영등굿', '음력 2월, 바람의 신 영등할망에게 바다의 평온과 풍요를 빌어요. 제주칠머리당영등굿은 2009년 유네스코 목록에 올랐어요.'],
    ['horse', '제주마', '고려 때부터 섬에서 길러 온 작고 튼튼한 말이에요. 제주의 제주마는 천연기념물로 보호받아요.'],
    ['pig', '제주 흑돼지', '온몸이 검고 야무진 제주 토종 돼지예요. 2015년 천연기념물이 되었고, 흑돼지구이는 제주의 대표 음식이에요.'],
    ['ganse', '제주올레길', '집으로 들어가는 좁은 골목이 올레예요. 파랑과 주황 리본, 조랑말 모양 간세를 따라 섬을 걸어요.'],
    ['bus', '해안도로', '바다를 끼고 섬을 도는 길이에요. 길가의 파란 선은 제주환상자전거길 표시예요.'],
    ['flower', '유채꽃', '봄이면 섬 곳곳이 노랗게 물들어요. 성산과 산방산, 녹산로의 유채밭이 유명해요.'],
    ['squid_boat', '한치잡이 배', '여름밤 수평선에 줄지어 켜지는 환한 불빛이 한치를 부르는 배예요.'],
    ['harubang', '돌하르방', '현무암으로 깎은 할아버지 석상이에요. 옛 제주 성문 앞에서 마을을 지켰어요.'],
    ['jeongnang', '정낭', '대문 대신 나무 막대 셋을 걸쳐요. 하나도 없으면 집에 있고, 셋 다 걸리면 멀리 나갔다는 뜻이에요.'],
    ['bangsatap', '방사탑', '마을의 기운이 약한 곳에 돌을 쌓아 나쁜 기운을 막았어요.'],
    ['heobeok', '물허벅', '샘에서 물을 길어 등에 지고 나르던 제주의 물동이예요.'],
    ['fest_summer', '테우', '통나무를 엮어 만든 제주의 뗏목 배예요. 자리돔을 잡고 해초를 걷을 때 탔어요.'],
    ['jangdok', '장독대', '된장과 간장을 담은 옹기를 볕 좋은 곳에 모아 두던 한국 집의 풍경이에요.'],
  ];
  // 꾸미기: 하나 놓을 때마다 마을 매력이 올라 판매가가 조금씩 오릅니다.
  D.decor = {
    flower:   { name: '유채꽃밭', cost: 60, charm: 1 },
    wall:     { name: '돌담', cost: 40, charm: 1 },
    tangerine:{ name: '감귤나무', cost: 180, charm: 2 },
    camellia: { name: '동백나무', cost: 260, charm: 2 },
    harubang: { name: '돌하르방', cost: 600, charm: 4 },
    palm:     { name: '야자수', cost: 350, charm: 3 },
    deck:     { name: '평상', cost: 900, charm: 5 },
    pony:     { name: '조랑말', cost: 450, charm: 3 },
    choga:    { name: '제주 초가', cost: 1500, charm: 7 },
    jeongnang:{ name: '정낭', cost: 120, charm: 2 },
    bangsatap:{ name: '방사탑', cost: 380, charm: 3 },
    heobeok:  { name: '물허벅', cost: 220, charm: 2 },
    jangdok:  { name: '장독대', cost: 320, charm: 3 },
    cheongsa: { name: '청사초롱', cost: 280, charm: 3 },
    jeongja:  { name: '정자', cost: 2400, charm: 10 },
    light:    { name: '등대', cost: 5000, charm: 15 },
    gosari:   { name: '고사리밭', cost: 90, charm: 1 },
    suguk:    { name: '수국밭', cost: 150, charm: 2 },
    muhly:    { name: '핑크뮬리밭', cost: 200, charm: 2 },
    nokcha:   { name: '녹차밭', cost: 300, charm: 3 },
    doltap:   { name: '소원 돌탑', cost: 340, charm: 3 },
    cherry:   { name: '왕벚나무', cost: 520, charm: 4 },
    swing:    { name: '나무 그네', cost: 700, charm: 4 },
    frame:    { name: '바다 액자 사진터', cost: 800, charm: 5 },
    haenyeosang: { name: '해녀상', cost: 1200, charm: 6 },
    gotjawal: { name: '곶자왈 고목', cost: 1800, charm: 8 },
  };
  D.visitors = [
    { k: 'fish',    name: '자리돔 떼', at: 0.40, desc: '해조 사이로 돌아온 첫 손님', n: 14 },
    { k: 'eungalchi', name: '은갈치', at: 0.44, desc: '은빛 띠처럼 반짝이며 헤엄쳐요', n: 0 }, // 바깥 바다에서 헤엄칩니다 (js/isle.js)
    { k: 'crab',    name: '바위게', at: 0.48, desc: '바닥을 부지런히 청소해요', n: 4 },
    { k: 'seahorse',name: '해마', at: 0.64, desc: '잘피와 감태에 꼬리를 감고 살아요', n: 4 },
    { k: 'turtle',  name: '바다거북', rare: 1, at: 0.70, desc: '바다숲을 찾아 먼 길을 왔어요', n: 2 }, // 거북이와 돌고래는 바다 건강 70%쯤부터 보이기 시작합니다 (D.charm.from, D.graze.from)
    { k: 'ray',     name: '노랑가오리', at: 0.72, desc: '모래 위를 미끄러지듯 헤엄쳐요', n: 2 },
    { k: 'dolphin', name: '남방큰돌고래', rare: 1, at: 0.73, desc: '제주 바다가 살아났다는 증거', n: 3 },
  ];
  D.stages = [
    { at: 0,    name: '갯녹음', desc: '바다숲이 사라져 하얗게 변했어요' },
    { at: 0.25, name: '회복의 시작', desc: '바위에 새싹이 붙기 시작했어요' },
    { at: 0.5,  name: '푸른 바다', desc: '물고기와 해조가 돌아왔어요' },
    { at: 0.75, name: '풍요의 바다', desc: '모든 생명이 서로를 키워요' },
  ];
  D.quests = [
    { t: '잘 자란 미역을 톡 눌러 3번 수확하기', s: 'harvest', n: 3, c: 40 },
    { t: '어시장에서 해산물 4개 팔기', s: 'sold', n: 4, c: 40 },
    { t: '주문 1건 배달하기', s: 'order', n: 1, c: 60 },
    { t: '바다에 떠다니는 쓰레기 1개 줍기', s: 'trash', n: 1, c: 60 },
    { t: '건조장 짓기 (레벨 2)', s: 'b_dry', n: 1, abs: 1, c: 80 },
    { t: '빈 자리나 자라는 칸을 눌러 톳 심기', s: 'p_tot', n: 1, c: 80 },
    { t: '말린 미역 2개 만들기', s: 'm_dried', n: 2, c: 90 },
    { t: '새 바당 열기', s: 'zones', n: 2, abs: 1, c: 150 },
    { t: '바다 건강 42% 만들기', s: 'h', n: 42, abs: 1, c: 150 },
    { t: '해녀의 집 짓기 (레벨 3)', s: 'b_kitchen', n: 1, abs: 1, c: 200 },
    { t: '패각 공방 짓기 (레벨 4)', s: 'b_craft', n: 1, abs: 1, c: 250 },
    { t: '껍데기로 인공어초 만들기', s: 'm_reef', n: 1, c: 200 },
    { t: '바당에 인공어초 놓기', s: 'reef', n: 1, c: 300 },
    { t: '금채기로 바다 쉬게 하기', s: 'rest', n: 1, c: 300 },
    { t: '마을에 꾸미기 3개 놓기', s: 'decor', n: 3, c: 300 },
    { t: '바다 건강 60% 만들기', s: 'h', n: 60, abs: 1, c: 600 },
  ];
  // 하도리에서 시계 방향으로 제주를 한 바퀴 돌고, 부속 섬을 지나 먼바당으로 끝없이 이어집니다.
  const TOUR = ['하도', '종달', '우도', '성산', '신양', '표선', '위미', '법환', '대평', '사계', '모슬포', '고산', '한림', '애월', '이호', '조천', '함덕', '김녕', '월정', '세화', '비양도', '가파도', '마라도', '추자도'];
  // 새 바당이 열리는 차례: 숫자는 앞바다 줄 자리(0,1,2가 첫 줄, 3,4,5가 둘째 줄…), [x, z, 줄]은 섬을 둘러싼 자리.
  // 앞에서 시작해 양옆을 지나 뒤쪽으로 섬을 감싸며 열립니다. 섬·바위·등대가 있는 곳은 빠져 있습니다
  D.wrap = [0, 1, 2, [-26, 12.3, 0], [34.7, 3, 0], 3, 4, 5, [-38.7, -20.5, 0], [25.7, 21.3, 1], [-26, 21.7, 1], [-39.9, -32.7, 0], [36.7, 15.9, 1], 6, [-41.4, -44.8, 0], [43.6, 5.8, 1], 7, 8, [39.4, -57.4, 0], [-39.4, -56.9, 0], [46.7, -6.1, 1], [25.8, 31, 2], [-26, 31.1, 2], [-36.1, -68.7, 0], [35.7, -69.1, 0], [48, -18.3, 1], [-48, -18, 1], [37.4, 27, 2], [26.7, -77.4, 0], [-27.1, -77, 0], [-49.1, -30.2, 1], [46.5, 18.9, 2], [-50.6, -42.3, 1], [-52.6, 8.6, 2], [52.7, 8.3, 2], [-49.5, -54.5, 1], [49.4, -54.8, 1], [47.1, -66.9, 1], [-47.2, -66.6, 1], [-40.9, -77, 1], [40.6, -77.3, 1]];
  D.zoneName = i => (TOUR[i] || `먼바다 ${i - TOUR.length + 1}`) + ' 바당';
  // 계절: 기본은 제주의 실제 날짜와 시각. '빠른 시간'에서는 한 계절 8분. 어느 쪽이든 8분 중 후반 4분은 축제. 제철(up) 해산물은 빨리 자라고 비싸게 팔립니다.
  D.SEASON = 480; D.FEST_AT = 240;
  D.seasons = [
    { k: 'spring', name: '봄', icon: 'flower', up: ['miyeok', 'tot'], desc: '유채와 벚꽃이 피고 해조류가 쑥쑥 자라요.', fest: '영등굿', fd: '영등할망이 바다에 해초 씨를 뿌리고 가는 때예요. 첫 수확을 올려 해녀들의 무사한 물질을 빌어요.', hol: ['입춘', '새봄을 여는 입춘이에요. 대문에 입춘첩을 붙이고 복을 빌어요.'], skin: 'spring' },
    { k: 'summer', name: '여름', icon: 'hydrangea', up: ['seonggae', 'muneo'], desc: '수국이 피고 성게와 문어가 제철이에요.', fest: '여름 테우 잔치', fd: '제주 전통 뗏목 테우를 띄우고 여름 바다를 즐겨요.', hol: ['단오', '창포물에 머리를 감고 그네를 타며 더위를 이겨요.'], skin: 'summer' },
    { k: 'autumn', name: '가을', icon: 'eulalia', up: ['sora', 'gamtae'], desc: '억새가 물결치고 뿔소라 살이 올라요.', fest: '해녀축제', fd: '하도리 해녀들의 물질과 노래를 모두가 함께 기려요.', hol: ['추석', '햇곡식과 송편을 나누고 보름달에 소원을 빌어요.'], skin: 'autumn' },
    { k: 'winter', name: '겨울', icon: 'camellia', up: ['jeonbok', 'haesam'], desc: '동백이 붉게 피고 전복과 해삼이 귀해져요.', fest: '동백꽃 잔치', fd: '동백나무 아래에서 따끈한 떡국을 끓여 이웃과 나눠 먹어요.', hol: ['설날', '떡국을 먹고 세배를 드려요. 새해 복 많이 받으세요.'], skin: 'winter' },
  ];
  // 해녀 옷: s는 기록 이름(통계, lvl, zones, seen_생물), n만큼 채우면 열립니다.
  D.skins = {
    basic:    { name: '고무옷', desc: '검푸른 잠수복과 주황 태왁', s: 'lvl', n: 1, how: '처음부터' },
    mulot:    { name: '옛 물옷', desc: '하얀 물적삼과 물수건, 옛 해녀의 차림', s: 'lvl', n: 3, how: '레벨 3' },
    tangerine:{ name: '감귤 해녀', desc: '잎사귀 꼭지가 달린 동글동글 감귤 모자', s: 'harvest', n: 40, how: '물질 40번' },
    canola:   { name: '유채꽃 해녀', desc: '유채꽃 화관을 쓴 봄날의 해녀', s: 'decor', n: 4, how: '꾸미기 4개 놓기' },
    sora:     { name: '뿔소라 해녀', desc: '뾰족뾰족 소라 껍데기를 머리에', s: 'h_sora', n: 30, how: '뿔소라 30번 수확' },
    camellia: { name: '동백 해녀', desc: '붉은 동백을 꽂은 겨울 멋쟁이', s: 'order', n: 12, how: '주문 12건 배달' },
    harubang: { name: '돌하르방 해녀', desc: '벙거지를 눌러쓴 현무암 해녀', s: 'reef', n: 2, how: '인공어초 2번 놓기' },
    clean:    { name: '바다지킴이', desc: '초록 조끼와 재활용 태왁', s: 'trash', n: 15, how: '바다 쓰레기 15개 줍기' },
    turtle:   { name: '거북 해녀', desc: '등딱지를 멘 느긋한 잠수부', s: 'seen_turtle', n: 1, how: '바다거북 만나기' },
    dolphin:  { name: '돌고래 해녀', desc: '등지느러미가 달린 날쌘 물옷', s: 'seen_dolphin', n: 1, how: '남방큰돌고래 만나기' },
    muneo:    { name: '문어 해녀', desc: '문어가 머리에 눌러앉았어요', s: 'h_muneo', n: 8, how: '문어 8번 수확' },
    spring:   { name: '봄꽃 한복', desc: '벚꽃을 꽂은 분홍 저고리', s: 'fest_spring', n: 1, how: '영등굿 소원 모두 이루기' },
    summer:   { name: '테우 사공', desc: '밀짚모자를 쓴 여름 뱃사공', s: 'fest_summer', n: 1, how: '여름 테우 잔치 소원 모두 이루기' },
    autumn:   { name: '풍물패 해녀', desc: '고깔과 삼색 띠로 흥을 돋워요', s: 'fest_autumn', n: 1, how: '해녀축제 소원 모두 이루기' },
    winter:   { name: '해맞이 해녀', desc: '등 뒤로 새해 첫 해가 떠올라요', s: 'fest_winter', n: 1, how: '동백꽃 잔치 소원 모두 이루기' },
    sleepy:   { name: '잠옷 해녀', desc: '멍하니 꾸벅꾸벅, 별무늬 수면 모자', s: 'cheer', n: 100, how: '영차 100번' },
    seonggae: { name: '성게 해녀', desc: '몽글몽글한 보랏빛 성게 모자', s: 'h_seonggae', n: 15, how: '성게 15번 수확' },
    shell:    { name: '조개 해녀', desc: '부채 조개를 활짝 펼치고 진주를 품었어요', s: 'plant', n: 20, how: '해산물 20번 심기' },
    snowman:  { name: '눈사람 해녀', desc: '당근 코와 빨간 목도리, 나뭇가지 팔', s: 'winter', n: 1, how: '겨울에 놀러 오기' },
    galot:    { name: '갈옷 해녀', desc: '감물 들인 갈옷에 물허벅을 졌어요', s: 'lvl', n: 5, how: '레벨 5' },
    crab:     { name: '꽃게 해녀', desc: '집게발을 번쩍, 옆으로 걷고 싶어져요', s: 'plant', n: 60, how: '해산물 60번 심기' },
    pig:      { name: '흑돼지 해녀', desc: '분홍 코와 쫑긋한 귀, 돌돌 말린 꼬리', s: 'grow', n: 15, how: '키우기 15번' },
    rain:     { name: '비옷 해녀', desc: '샛노란 우비와 장화로 장마도 신나게', s: 'lvl', n: 8, how: '레벨 8' },
    pony:     { name: '조랑말 해녀', desc: '갈기와 꼬리를 휘날리는 제주 조랑말', s: 'sold', n: 400, how: '해산물 400개 팔기' },
    star:     { name: '불가사리 해녀', desc: '커다란 분홍 불가사리가 찰싹', s: 'plant', n: 200, how: '해산물 200번 심기' },
    hydrangea:{ name: '수국 해녀', desc: '파랑과 보라 꽃송이를 한 아름', s: 'decor', n: 10, how: '꾸미기 10개 놓기' },
    jelly:    { name: '해파리 해녀', desc: '하늘하늘 촉수가 달린 둥근 갓', s: 'harvest', n: 400, how: '물질 400번' },
    santa:    { name: '산타 해녀', desc: '선물 보따리를 메고 한라산에서 왔어요', s: 'grow', n: 35, how: '키우기 35번' },
    galchi:   { name: '은갈치 해녀', desc: '은빛으로 번쩍이는 긴 지느러미', s: 'lvl', n: 12, how: '레벨 12' },
    deer:     { name: '백록 해녀', desc: '한라산 백록담의 하얀 사슴', s: 'lvl', n: 15, how: '레벨 15' },
    yongwang: { name: '용왕 해녀', desc: '황금 왕관과 산호 망토', s: 'lvl', n: 18, how: '레벨 18' },
    seolmun:  { name: '설문대할망', desc: '구름 머리에 오름 치마를 두른 제주의 여신', s: 'lvl', n: 22, how: '레벨 22' },
  };
  // 실제 제주 축제. from/to는 [월, 일], y는 그 날짜가 확인된 회차의 해. 새 일정이 발표되면 날짜와 y만 바꾸면 됩니다 (2027-01-01 조사)
  // 행운의 손님: 거북이와 돌고래는 every초마다 chance 확률로만 나타나 stay초 머물다 가고, 만나면 작은 선물을 줍니다. crowd: 바다 건강이 이만큼이면 다른 바다 친구가 모두 모입니다
  // 제주 토속신: 바다 건강이 at 이상이면 every초마다 번갈아 찾아와 stay초 동안 제주를 둘러 살피고, 떠나며 바당을 키워 줍니다
  D.gods = { at: .75, first: 50, every: 200, stay: 50, grow: .4, clean: .01, list: [{ k: 'seolmundae', name: '설문대할망', desc: '제주 섬을 빚은 큰 할망이 섬을 둘러 살펴요' }, { k: 'yeongdeung', name: '영등할망', desc: '바람을 타고 와 바다에 씨를 뿌려요' }] };
  D.charm = { from: .7, every: 120, chance: .3, stay: 70, coins: 30, crowd: .8, pod: .85, podChance: .5 }; /* from: 바다 건강이 이만큼 되기 전에는 돌고래와 거북이가 아예 오지 않습니다 */ // crowd: 바다 건강이 이만큼이면 돌고래와 거북이가 행운의 손님이 아니라 늘 머물고, 건강이 오를수록 더 많이 모입니다(96%에 돌고래 여섯, 새끼 하나, 거북이 넷). pod: 돌고래는 평소 한 마리씩 오고, 바다 건강이 이만큼이면 podChance 확률로 무리 지어 옵니다
  // 조랑말마다 이름과 성격. mood: yes 흔쾌히 태워 줌, no 안 태워 줌, away 못 들은 척 가 버림, maybe 그날 기분 따라, baby 아직 아기. pitch: 울음소리 높이
  D.ponies = [{ n: '밤이', act: 'hop', mood: 'yes', hi: '히이잉! 반가워요', say: '좋아요! 꽉 잡아요', pitch: 1 }, { n: '눈이', act: 'shake', mood: 'no', hi: '푸르르~ 갈기 예쁘죠?', say: '흥! 갈기 헝클어져요. 안 태워 줘요', pitch: 1.25 }, { n: '먹이', act: 'nod', mood: 'away', hi: '(풀 뜯느라 바빠요)', say: '… 못 들은 척 가 버려요', pitch: .8 },
    { n: '보리', act: 'hop', mood: 'yes', hi: '히힝? 당근 있어요?', say: '신난다! 한 바퀴 돌아요', pitch: 1.1 }, { n: '돌이', act: 'nod', mood: 'maybe', hi: '킁킁, 귤 냄새가 나요', say: '오늘은 기분이 좋아요. 타요!', no: '오늘은 좀 피곤해요. 다음에요', pitch: .9 }, { n: '콩이', act: 'bounce', mood: 'baby', hi: '히잉! 나도 나도!', say: '아직 아기라서 못 태워요. 대신 깡충!', pitch: 1.6 },
    /* 여기부터는 다같이 놀래요에서만 나오는 말 (D.ponyMore와 같은 차례) */
    { n: '한라', act: 'hop', mood: 'yes', hi: '푸르릉! 달릴 준비 됐어요', say: '좋아요! 바람처럼 달려요', pitch: 1.05 }, { n: '오름', act: 'nod', mood: 'no', hi: '(꾸벅꾸벅 졸아요)', say: '지금은 낮잠 시간이에요. 안 태워 줘요', pitch: .85 }, { n: '까망', act: 'nod', mood: 'away', hi: '(나비를 쳐다봐요)', say: '… 나비를 따라 가 버려요', pitch: .75 },
    { n: '유채', act: 'hop', mood: 'yes', hi: '히힝! 놀러 왔어요?', say: '어서 타요! 꽃길로 가요', pitch: 1.2 }, { n: '파도', act: 'shake', mood: 'maybe', hi: '킁킁, 바다 냄새가 나요', say: '좋아요, 오늘은 달리고 싶어요', no: '오늘은 바람이 세서 싫어요', pitch: .95 }, { n: '동백', act: 'hop', mood: 'yes', hi: '히이잉~ 반가워요', say: '천천히 한 바퀴 돌아요', pitch: 1.15 }];
  D.ponyMore = [['horse_w', -21.4, -14.6], ['horse', -22.2, -18.6], ['horse_d', -20.6, -20.2], ['horse', 20.2, -10.6], ['horse_w', 21.2, -15.4], ['horse_d', 19.4, -28.2]];
  D.townEra = 2; // 함께 키우는 마을의 회차. 올리면 모두의 공유 마을이 처음부터 다시 시작합니다(혼자 마을과 지갑은 그대로)
  D.ponyRide = 16; // 한 번 타는 시간(초)
  D.gyulSay = ['냠! 새콤달콤해요', '껍질 까서 한 입!', '손끝이 노래졌어요', '하나만 더!', '겨울 귤이 제일 달아요']; // 귤 따 먹을 때
  D.phases = { dawn: ['새벽', '고요한 새벽 바다예요'], morning: ['아침', '아침 해가 떠올랐어요'], day: ['낮', '한낮 햇살이 가득해요'], after: ['오후', '나른한 오후 햇살이에요'], dusk: ['저녁', '노을이 물들어요'], night: ['밤', '별이 뜬 밤바다예요'] }; // 하루의 여섯 때 (SCENERY.phase)
  D.graze = { from: .7, every: 180, come: 9, eat: 6, leave: 9, clean: .01, grow: 2, rich: { at: .75, every: 80, n: 3 } }; // rich: 풍요의 바다(건강 at 이상)에서는 더 자주, 한 번에 n자리까지 전복 같은 귀한 먹거리부터
  // 거북이와 돌고래가 바당에 들르는 간격(초), 머무는 시간, 맑아지는 정도, 먹힌 자리가 다시 자라는 빠르기
  D.oil = { first: 40, every: 420, n: 5, wipe: 4, self: .1, clean: .05, drop: .55, help: .25, vol: { cost: 2, time: 40, per: 6, n: 8 }, calm: { at: .9, x: 3 }, multi: { cycle: 240, stay: 240, wipe: 12, self: .03, n: 10, team: 2, floor: .05, crowd: 6, rich: .72, lift: .004, mend: .0025, ebb: { part: .3, hold: 20, wait: 90 } } /* ebb: 함께하던 사람이 part만큼(적어도 1명) 줄어 hold초가 지나면 바다 순환이 약해져 기름띠가 다시 퍼집니다. wait초에 한 번까지 */ }; // multi.lift: 사람이 모였을 때 바다가 오르는 빠르기(초당), multi.mend: 다 닦은 뒤 잃었던 건강이 천천히 돌아오는 빠르기(초당). vol: 진주 cost개로 자원봉사자 n명을 모시면 time초 동안 per초에 한 곳씩 닦아 줍니다. drop: 기름띠가 뜨면 바다 건강이 이만큼 뚝 떨어지고 다 닦으면 돌아옵니다. help: 쉬던 해녀 한 명이 보태는 닦는 빠르기. multi.stay가 cycle과 같으면 다 닦을 때까지 흩어지지 않습니다. 접속한 사람이 crowd명이면 기름띠가 떠도 건강이 rich 아래로 내려가지 않습니다. calm: 바다 건강이 at 이상이면 기름띠가 x배 드물게 옵니다. // multi: '다같이 놀래요'에서는 cycle초마다 모두에게 같은 기름띠가 뜨고, 접속한 사람 수만큼 한 번에 닦입니다. team은 동시에 닦는 이웃 조 수. 기름띠 행사: 첫 시작과 간격(초), 기름띠 수, 닦는 횟수, 해녀들이 스스로 닦는 빠르기(초당), 다 닦으면 오르는 건강
  D.relief = { // 현실의 피해 돕기 안내. 상황이 바뀌면 여기만 고치면 됩니다
    // 기사 원문에서 읽은 내용만 적습니다. 원문을 열어 보지 못한 것은 넣지 않습니다
    title: '제주 바다가 기름에 덮였어요', fact: '2026년 12월 25일 진도 앞바다에서 선박이 충돌해 기름(벙커C유 약 422킬로리터로 추정)이 새어 나왔어요. 제주 구좌읍 해안까지 밀려와 동복리 해녀들도 갯바위의 기름을 직접 닦고 있어요.',
    // [이름, 설명, 전화, 주소, 단추 글]
    give: [['희망브리지 전국재해구호협회', '방제에 나선 사람들을 돕는 성금을 받고, 1월 2일부터 현장에 도시락을 하루 800인분 보내요. 개인은 누리집에서, 기업과 단체는 전화로 문의해요.', '1544-9595', 'https://hopebridge.or.kr/', '누리집 열기']],
    help: [['제주시자원봉사센터', '12월 31일 봉사자들이 이 센터를 통해 구좌읍 해안 방제에 참여했어요. 썰물 시간에 맞춰 일정이 정해져요.', '', 'https://www.jejusi1365.or.kr/', '누리집 열기']],
    // SNS에서 본 소식: 개인이 올린 글이라 공식 확인이 아닙니다. 글에 적힌 내용만 옮기고, 개인 전화번호는 옮기지 않습니다
    sns: [['X @jeju_tangerines', '자원봉사 신청 안내 글이에요. 앞으로는 전화가 아니라 구글폼으로 미리 신청을 받고, 구좌읍 행원·월정 해안에서 오전 8시~12시에 기름을 닦을 예정이라고 해요. 준비물은 장화, 작업복, 고무장갑, 면장갑, 보호안경, 주걱이나 긁개이고, 방제복과 흡착재는 제주시가 준다고 해요. 1월 1일은 날씨가 나빠 쉬었고, 신청한 사람에게 일정과 장소를 따로 알려 준다고 해요. 신청 링크는 글 안에 있어요.', '', 'https://x.com/jeju_tangerines/status/2138577520010432852', '글 보기']],
    snsNote: '개인이 SNS에 올린 글이라 공식 확인은 아니에요. 신청하거나 돈을 보내기 전에 내용을 꼭 확인하세요.',
    note: '이 게임은 돈을 받지 않고, 위 기관과 제휴하지도 않았어요.',
    spread: { per: .05, max: 2 }, // 이 안내를 열어 본 사람 한 명마다 바다 회복이 per만큼 빨라집니다 (최대 max배 더)
    care: '1월 1일에는 강풍과 높은 파도 때문에 자원봉사자가 참여할 수 없었어요. 바로 바닷가로 가지 말고, 센터에 모집 여부를 먼저 확인하세요.', asof: '2027년 1월 1일',
    src: [['한국NGO신문', 'https://www.ngonews.kr/news/articleView.html?idxno=247754'], ['뉴스N제주', 'https://www.newsnjeju.com/news/articleView.html?idxno=308128'], ['아시아경제', 'https://view.asiae.co.kr/article/2026123015414337344'], ['파이낸셜뉴스', 'https://www.fnnews.com/news/202701011342444493']]
  };
  // 인어와 용왕의 모습 [모델, 이름, 드문 모습이면 1]. 드문 모습은 rareLook 배만큼만 뽑힙니다. 생김새는 js/models.js
  D.rareLook = .15;
  D.looks = {
    mer: [['mermaid', '분홍 머리 인어'], ['mer_dong', '동백 인어'], ['mer_gyul', '감귤 인어'], ['mer_wave', '파도 인어'], ['mer_hanbok', '한복 인어'], ['mer_surf', '서퍼 인어'], ['mer_jelly', '해파리 인어', 1], ['mer_gold', '황금 인어', 1], ['mer_halmang', '해녀 할망 인어', 1]],
    king: [['yongwang', '용왕님'], ['king_gyul', '감귤 용왕님'], ['king_dong', '동백 용왕님'], ['king_surf', '서핑 용왕님'], ['king_hip', '힙합 용왕님'], ['king_night', '별밤 용왕님', 1], ['king_gold', '황금 용왕님', 1], ['king_sleep', '잠옷 용왕님', 1]],
  };
  D.look = (kind, r) => { const L = D.looks[kind], w = q => q[2] ? D.rareLook : 1; r *= L.reduce((a, q) => a + w(q), 0); return L.find(q => (r -= w(q)) < 0) || L[0]; };
  // 함께 키우는 마을: i번째 칸은 모두 합쳐 need(i)점이 모이면 열립니다. give는 한 일마다 쌓이는 점수, idle은 함께 있기만 해도 1점이 쌓이는 초
  // 기름띠가 떠 있을 때 해산물이 상하는 속도(초당), 상해도 남는 바닥, 다시 자라는 배율, 바다 친구가 달아나는 데 걸리는 초
  D.spoil = { solo: { rot: .006, floor: .5, grow: .6, flee: 14 }, multi: { rot: .12, floor: .12, grow: .15, flee: 5 } };
  D.town = { need: i => Math.round(20 * Math.pow(i, 1.6)), give: { cheer: 1, plant: 1, trash: 5, order: 5, oil: 20 }, idle: 10 };
  D.luck = n => ({ chance: n, fast: 1 + .25 * (n - 1) }); // 접속한 사람 n명일 때 인어와 별주부전 식구들이 나올 확률과 간격에 곱하는 값 (혼자면 1)
  D.tale = { always: false, chance: .1, every: 240, stay: 90, back: 20 }; // 별주부전 식구들(용왕, 토끼와 자라). 시험할 때는 always를 true로
  D.home = 'https://claude.ai/artifact/8PnHmb6GygLoJZVUGU8N9j'; /* 다같이 놀기와 소식판이 열리는 곳: 여러 사람을 이어 주는 저장소가 Claude 쪽에 있어서, 일반 주소(D.link)에서는 혼자 놀기만 됩니다 */
  D.alone = () => typeof location !== 'undefined' && location.hostname === D.link.split('/')[2]; /* 지금 일반 주소(D.link)에서 열려 있는가. 주소 이름으로 가립니다 */
  D.link = 'https://sumbimaeul.github.io/'; // 친구에게 보내는 게임 주소 (게임이 있는 곳으로 넘겨 주는 짧은 주소)
  D.festivals = [
    { k: 'seongsan', n: '성산일출축제', p: '성산일출봉', from: [12, 31], to: [1, 1], y: '2026~2027', x: -28.9, z: -19.5, a: -.08, m: 'fair_sun', s: 3, t: '전야제와 불꽃놀이로 해를 보내고 새해 첫 해를 맞아요. 떡국도 나눠 먹어요.' },
    { k: 'penguin', n: '국제펭귄수영대회', p: '중문색달해변', from: [1, 1], to: [1, 1], y: '2027', x: -20.5, z: -70.5, m: 'fair_penguin', s: 3, t: '새해 첫날 겨울 바다에 뛰어들며 건강과 소망을 빌어요.' },
    { k: 'ipchun', n: '탐라국 입춘굿', p: '제주목관아', from: [2, 2], to: [2, 4], y: '2026', x: 29.2, z: -7.5, m: 'fest_spring', s: 3, t: '입춘을 맞아 한 해의 풍농과 안녕을 비는 굿이에요.' },
    { k: 'deulbul', n: '제주들불축제', p: '새별오름', from: [3, 9], to: [3, 14], y: '2026', x: 19.5, z: -43, h: 2.7, m: 'fair_fire', s: 0, t: '오름에 불을 놓아 묵은 풀을 태우던 목축 문화에서 온 축제예요.' },
    { k: 'beotkkot', n: '전농로 왕벚꽃축제', p: '제주시 전농로', from: [3, 27], to: [3, 29], y: '2026', x: 29.2, z: -7.5, m: 'fest_spring', s: 0, t: '제주가 고향인 왕벚나무 꽃길을 함께 걸어요.' },
    { k: 'yuchae', n: '서귀포유채꽃축제', p: '가시리 녹산로', from: [4, 4], to: [4, 5], y: '2026', x: -22.4, z: -24, m: 'fest_spring', s: 0, t: '조랑말체험공원 일대가 노란 유채꽃으로 물들어요.' },
    { k: 'tewoo', n: '이호테우축제', p: '이호테우해변', from: [7, 31], to: [8, 2], y: '2026', x: 31, z: -16.5, m: 'fest_summer', s: 1, t: '전통 뗏목 테우를 띄우고 멸치잡이를 재현해요. 해녀들의 횃불 행렬도 있어요.' },
    { k: 'haenyeo', n: '제주해녀축제', p: '구좌읍 해녀박물관', from: [9, 19], to: [9, 20], y: '2026', x: 18.2, z: -6.2, m: '', s: 2, t: '물질 체험과 숨비가요제로 제주해녀문화를 기려요.' },
    { k: 'tamna', n: '탐라문화제', p: '제주시민복지타운광장', from: [10, 17], to: [10, 21], y: '2026', x: 29.2, z: -7.5, m: 'fest_autumn', s: 2, t: '제주의 신화와 민속, 예술이 한자리에 모이는 큰 잔치예요.' },
  ];
  // 인어: every초마다 chance 확률로 stay초 동안만 나타납니다. 시험할 때는 always를 true로 바꾸면 항상 보입니다
  D.mermaid = { always: false, chance: .05, every: 300, stay: 90, back: 25, trash: 3, clean: .04 };
  D.diverNames = ['순자', '옥순', '춘자', '영자', '말순', '금순', '정희', '복순', '미자', '경자', '혜숙', '은실'];
  root.DATA = D;
  if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
