#!/usr/bin/env python3
"""번역 검사: 원문(git 기준 커밋의 변환본)과 번역본의 구조를 비교한다.

사용: python3 -I scripts/check-translation.py [--base d04bae3] 파일...
파일 경로는 저장소 루트 기준(src/content/docs/docs/...). 문제 없으면 OK 한 줄.
"""
import re, subprocess, sys

BASE = "d04bae3"
args = sys.argv[1:]
if args[:1] == ["--base"]:
    BASE, args = args[1], args[2:]

HANGUL = re.compile(r"[가-힣]")
FENCE = re.compile(r"^(\s*)(`{3,}|~{3,})(.*)$")
LINK = re.compile(r"\]\(([^)\s]+)")
COMMENT = re.compile(r"^\s*(#|//|/\*|\*|<!--|--)")


def split(text):
    fm, body = {}, text
    if text.startswith("---\n"):
        end = text.find("\n---", 4)
        if end != -1:
            for line in text[4:end].splitlines():
                m = re.match(r"^([A-Za-z_][\w.-]*):", line)
                if m:
                    fm[m.group(1)] = line
            body = text[end + 4:]
    return fm, body


def parse(body):
    code, prose, cur, fence = [], [], None, None
    for line in body.splitlines():
        m = FENCE.match(line)
        if fence is None and m:
            fence, cur = m.group(2)[0] * 3, {"lang": m.group(3).strip(), "lines": []}
            continue
        if fence is not None:
            if line.strip().startswith(fence) and line.strip().strip(fence[0]) == "":
                code.append(cur)
                fence = cur = None
            else:
                cur["lines"].append(line)
            continue
        prose.append(line)
    return code, prose


def english_prose(prose):
    out = []
    for i, line in enumerate(prose):
        s = line.strip()
        if not s or s.startswith(("<", "|", "![", "import ", "export ", ":::")) or HANGUL.search(s):
            continue
        plain = re.sub(r"`[^`]*`|\[[^\]]*\]\([^)]*\)|https?://\S+|<[^>]+>", " ", s)
        words = re.findall(r"[A-Za-z]{2,}", plain)
        if len(words) >= 5:
            out.append(s[:90])
    return out


bad = 0
for path in args:
    try:
        orig = subprocess.run(["git", "show", f"{BASE}:{path}"], capture_output=True, text=True, check=True).stdout
    except subprocess.CalledProcessError:
        print(f"{path}: 기준 커밋에 원문 없음")
        bad += 1
        continue
    tr = open(path, encoding="utf-8").read()
    problems = []
    ofm, obody = split(orig)
    tfm, tbody = split(tr)
    if set(ofm) != set(tfm):
        problems.append(f"frontmatter 키 다름: {sorted(set(ofm) ^ set(tfm))}")
    for k in ofm:
        if k not in ("title", "description", "label") and k in tfm and ofm[k] != tfm[k] and not k.startswith("sidebar"):
            problems.append(f"frontmatter {k} 값 바뀜")
    ocode, oprose = parse(obody)
    tcode, tprose = parse(tbody)
    if len(ocode) != len(tcode):
        problems.append(f"코드 블록 수 {len(ocode)}→{len(tcode)}")
    else:
        for n, (a, b) in enumerate(zip(ocode, tcode), 1):
            if a["lang"] != b["lang"]:
                problems.append(f"코드 블록 {n} 언어 표기 바뀜")
            al = [l for l in a["lines"] if not COMMENT.match(l)]
            bl = [l for l in b["lines"] if not COMMENT.match(l)]
            if len(al) != len(bl) or sum(x != y for x, y in zip(al, bl)) > max(1, len(al) // 10):
                problems.append(f"코드 블록 {n} 내용 바뀜(주석 외)")
    ol, tl = LINK.findall(obody), LINK.findall(tbody)
    if sorted(ol) != sorted(tl):
        miss = sorted(set(ol) - set(tl))[:5]
        problems.append(f"링크 대상 다름 {len(ol)}→{len(tl)} 빠짐 예: {miss}")
    for tag in (":::note", ":::tip", ":::caution", ":::danger"):
        if obody.count(tag) != tbody.count(tag):
            problems.append(f"{tag} 수 {obody.count(tag)}→{tbody.count(tag)}")
    oh = sum(1 for l in oprose if l.startswith("#"))
    th = sum(1 for l in tprose if l.startswith("#"))
    if oh != th:
        problems.append(f"제목 수 {oh}→{th}")
    if not HANGUL.search(tfm.get("title", "")) and HANGUL.search(tbody) is not None and len(english_prose(oprose)) > 0:
        problems.append("title 미번역")
    eng = english_prose(tprose)
    if eng:
        problems.append(f"영어 문장 남음 {len(eng)}줄 예: {eng[0]!r}")
    if not HANGUL.search(tbody) and english_prose(oprose):
        problems.append("번역 안 됨")
    if problems:
        bad += 1
        print(f"{path}:")
        for p in problems:
            print(f"  - {p}")
if not bad:
    print("OK", len(args))
sys.exit(1 if bad else 0)
