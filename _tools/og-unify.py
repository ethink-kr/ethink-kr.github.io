#!/usr/bin/env python3
"""에씽크 공유 썸네일(OG) 통일 생성기.

모든 페이지·글 썸네일을 같은 양식으로 만든다.
- 1200×630, 크림 배경, 왼쪽 진녹색 바, 점선 여백선, 노란 인덱스 탭
- 윗줄(코너·묶음) → 제목(명조) → 설명/수업 질문 → Ethink · 주소, 오른쪽 아래 여백이 얼굴
사용: python3 _tools/og-unify.py  (저장소 루트에서 실행, 전체 재생성)
"""
import glob
import os
import re

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), "..")
OG = os.path.join(ROOT, "assets", "og")
FACE = os.path.join(ROOT, "assets", "character", "yeobaeki.png")

SERIF = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"
SANS = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
SANS_B = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
MONO = "/usr/share/fonts/truetype/noto/NotoSansMono-Regular.ttf"

BG = (245, 246, 243)
INK = (28, 36, 33)
MUTED = (91, 102, 98)
GREEN = (35, 97, 79)
YELLOW = (242, 223, 116)
CREAM = (250, 246, 235)

W, H = 1200, 630
LEFT = 92
RIGHT = 92


def font(path, size):
    return ImageFont.truetype(path, size, index=2 if path.endswith(".ttc") else 0)


def wrap(draw, text, fnt, max_w):
    """어절 단위로 줄을 나눈다. 한 어절이 줄보다 길 때만 음절로 나눈다."""
    lines = []
    for para in text.split("\n"):
        line = ""
        for word in para.split(" "):
            cand = f"{line} {word}".strip()
            if draw.textlength(cand, font=fnt) <= max_w:
                line = cand
                continue
            if line:
                lines.append(line)
            if draw.textlength(word, font=fnt) <= max_w:
                line = word
            else:
                line = ""
                for ch in word:
                    if draw.textlength(line + ch, font=fnt) <= max_w or not line:
                        line += ch
                    else:
                        lines.append(line)
                        line = ch
        lines.append(line)
    return lines


def fit_title(draw, title, max_w, max_lines=3):
    for size in range(84, 47, -4):
        fnt = font(SERIF, size)
        lines = wrap(draw, title, fnt, max_w)
        if len(lines) <= max_lines:
            return fnt, lines, size
    fnt = font(SERIF, 48)
    return fnt, wrap(draw, title, fnt, max_w)[:max_lines], 48


def make(name, kicker, title, sub, path):
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 18, H], fill=GREEN)
    # 점선 여백선
    for y in range(36, H - 30, 26):
        d.line([58, y, 58, y + 13], fill=(170, 195, 185), width=3)
    # 노란 인덱스 탭
    d.rectangle([W - 150, 0, W - 92, 44], fill=YELLOW)
    d.rectangle([W - 150, 0, W - 92, 44], outline=GREEN, width=3)

    max_w = W - LEFT - RIGHT
    d.text((LEFT, 64), kicker, font=font(SANS_B, 25), fill=GREEN)
    fnt, lines, size = fit_title(d, title, max_w)
    y = 118
    for line in lines:
        d.text((LEFT, y), line, font=fnt, fill=INK)
        y += int(size * 1.28)
    if sub:
        sf = font(SANS, 29)
        room = 2 if len(lines) <= 2 else 1
        all_lines = wrap(d, sub, sf, max_w - 80)
        slines = all_lines[:room]
        if len(all_lines) > room:
            slines[-1] = slines[-1].rstrip(" .,") + "…"
        y += 20
        for line in slines:
            d.text((LEFT, y), line, font=sf, fill=MUTED)
            y += 44

    # 바닥: Ethink · 주소 / 여백이 얼굴
    d.text((LEFT, H - 92), "Ethink", font=font(SERIF, 32), fill=INK)
    url = "ethink.kr" + path
    uf = font(MONO, 25)
    d.text((LEFT + 128, H - 86), url, font=uf, fill=GREEN)
    if os.path.exists(FACE):
        face = Image.open(FACE).convert("RGB").resize((132, 132), Image.LANCZOS)
        mask = Image.new("L", (132, 132), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, 131, 131], fill=255)
        im.paste(face, (W - 164, H - 164), mask)
        d.ellipse([W - 164, H - 164, W - 33, H - 33], outline=GREEN, width=3)

    out = os.path.join(OG, name + ".jpg")
    im.save(out, quality=90, optimize=True)
    print(out)


PAGES = [
    ("site", "세상을 윤리로 다시 생각하다", "Ethink",
     "뉴스 한 편, 책 한 권을 윤리의 눈으로 다시 읽습니다.\n여백이와 함께 교과서 여백에서 질문을 적어요.", "/"),
    ("reading", "코너 · 책에서 찾은 수업 거리", "윤리로 읽는 책",
     "읽은 책에서 수업과 이어 볼 문장과 질문을 정리합니다.", "/reading/"),
    ("lab", "윤리 실험실", "고르고, 읽고, 다시 생각하기",
     "혼자 해 봐도 좋고, 수업 도입이나 한 차시 활동으로 써도 좋습니다.", "/ethics-lab/"),
    ("tools", "출제 도구", "시험지에 바로 붙이는 그림",
     "설치 없이 브라우저에서 만들고 PNG로 저장합니다.", "/tools/"),
    ("channel", "길벗 도덕·윤리 카카오 채널", "길벗 채널 모아 보기",
     "우리의 오늘과 윤리적 삶 · 윤리 사상가, 나는 누구인가요 · 명화로 보는 윤리 사상", "/channel/"),
    ("about", "소개", "여백이와 함께 읽는 에씽크",
     "길벗 윤리 교과서·청소년 교양 단행본 편집자 박재형이 운영합니다.", "/about/"),
    ("saved", "찜한 글", "찜한 글 모아 보기",
     "글마다 있는 「☆ 찜」을 누르면 여기에 모입니다.", "/saved/"),
    ("thinker", "윤리 실험실 · 체험 01", "나와 닮은 사상가는?",
     "이름을 가린 문장 16개로 찾는 나의 철학 짝꿍", "/ethics-lab/thinker/"),
    ("timetable", "윤리 실험실 · 체험 02", "내 삶의 시간표",
     "일주일 56시간, 무엇에 시간을 건네겠어요?", "/ethics-lab/timetable/"),
    ("atlas", "윤리 실험실 · 체험 07", "윤리 사상 지형도",
     "연도를 따라 세계 지도 위에 나타나는 교과서 속 사상가 115명", "/ethics-lab/atlas/"),
    ("lives", "윤리 실험실 · 체험 08", "사상가의 생애 지도",
     "탄생부터 논박까지, 지도 위에서 장면으로 따라가는 사상가 22명", "/ethics-lab/lives/"),
    ("board", "의견 보내기", "운영자에게 의견 보내기",
     "운영자만 읽는 의견을 남깁니다. 제목만 공개됩니다.", "/board/"),
    ("clipart", "출제 도구", "윤리 출제 클립아트 스튜디오",
     "벤다이어그램·상호 비판·순서도·XYZ 도식과 사상가 삽화", "/tools/clipart/"),
    ("2026-10-16", "윤리로 읽는 뉴스 1호 · 2026. 10. 16. · 3건",
     "국제법이 묻는 정의, AI를 멈출 권한, 죽음을 고를 권리",
     "노벨평화상 나비 필라이 · 카카오 AI 윤리 원칙 · 조력사망 논쟁", "/weekly/2026-10-16/1/"),
]


def front_matter(path):
    text = open(path, encoding="utf-8").read()
    fm = text.split("---")[1]
    data = {}
    for line in fm.splitlines():
        m = re.match(r"^(\w+): (.+)$", line)
        if m:
            data[m.group(1)] = m.group(2).strip().strip('"')
    return data


def main():
    os.makedirs(OG, exist_ok=True)
    for name, kicker, title, sub, path in PAGES:
        make(name, kicker, title, sub, path)
    for f in sorted(glob.glob(os.path.join(ROOT, "_items", "*", "*.md"))):
        fm = front_matter(f)
        date = os.path.basename(os.path.dirname(f))
        num = os.path.splitext(os.path.basename(f))[0]
        make(f"{date}-{num}", f"윤리로 읽는 뉴스 · {fm.get('section', '')}",
             fm["title"], fm.get("question", ""), f"/weekly/{date}/{num}/")
    for f in sorted(glob.glob(os.path.join(ROOT, "_reads", "*.md"))):
        fm = front_matter(f)
        slug = os.path.splitext(os.path.basename(f))[0]
        make(slug, f"윤리로 읽는 책 · {fm.get('book', '')}",
             fm["title"], fm.get("question", ""), f"/reading/{slug}/")


if __name__ == "__main__":
    main()
