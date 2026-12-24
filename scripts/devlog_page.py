"""Turn docs/DEVLOG.md into a standalone page (index.html + images) in the folder given as argv[1]."""
import html, pathlib, re, shutil, sys

root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
body, in_list = [], False
inline = lambda t: re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', html.escape(t))
for line in (root / 'docs' / 'DEVLOG.md').read_text().splitlines():
    if in_list and not line.startswith('- '):
        body.append('</ul>'); in_list = False
    m = re.match(r'!\[(.*?)\]\(screenshots/(.+?)\)', line)
    if m:
        shutil.copy(root / 'docs' / 'screenshots' / m.group(2), out / m.group(2))
        body.append(f'<figure><img src="{m.group(2)}" alt="{html.escape(m.group(1))}" loading="lazy"><figcaption>{html.escape(m.group(1))}</figcaption></figure>')
    elif line.startswith('# '): body.append(f'<h1>{inline(line[2:])}</h1>')
    elif line.startswith('## '): body.append(f'<h2>{inline(line[3:])}</h2>')
    elif line.startswith('### '): body.append(f'<h3>{inline(line[4:])}</h3>')
    elif line.startswith('- '):
        if not in_list: body.append('<ul>'); in_list = True
        body.append(f'<li>{inline(line[2:])}</li>')
    elif line.strip(): body.append(f'<p>{inline(line)}</p>')
if in_list: body.append('</ul>')
(out / 'index.html').write_text(f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Woodshed dev log</title>
<meta name="claude:search" content="Development log for Woodshed, a music practice app. Lists what was added in each version, newest first, with a screenshot of each new feature: chord voicings, drills, sheet music, the play-along lane and instrument fingerings. A dark changelog page with pictures.">
<style>
body{{margin:0;background:#14161b;color:#ece9e2;font:16px/1.55 'Avenir Next','Segoe UI',system-ui,sans-serif}}
main{{max-width:980px;margin:0 auto;padding:24px 16px 60px}}
h1{{font-size:30px;margin:0 0 4px}} h2{{font-size:21px;margin:44px 0 10px;padding-top:18px;border-top:1px solid #2e333f;color:#f2b84b}}
h3{{font-size:18px;margin:28px 0 8px}}
p{{color:#9aa0ad;margin:6px 0}} ul{{padding-left:20px;margin:8px 0 16px}} li{{margin:6px 0}} b{{color:#fff}}
figure{{margin:14px 0}} img{{max-width:100%;height:auto;border-radius:12px;border:1px solid #2e333f;display:block}}
figcaption{{font-size:13px;color:#9aa0ad;margin-top:6px}}
</style></head><body><main>
{chr(10).join(body)}
</main></body></html>""")
print('wrote', out / 'index.html', 'with', len(list(out.glob('*.png'))), 'images')
