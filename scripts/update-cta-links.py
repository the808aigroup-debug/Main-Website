#!/usr/bin/env python3
"""
Update all CTA buttons across all source files to use the Calendly booking link.
Targets:
  - client/src/geo-pages/*.ts  (React geo-pages data — HTML strings embedded in TS)
  - client/public/home.html    (homepage served via iframe)
  - geo-pages-source/*.html    (static GEO page HTML files)

Replacements:
  - href="tel:+18084906238" on CTA buttons → href="https://calendly.com/the808aigroup/15min" target="_blank"
  - href="https://808aigroup.com/#contact" → href="https://calendly.com/the808aigroup/15min" target="_blank"
  - href="https://808aigroup.com/#book"   → href="https://calendly.com/the808aigroup/15min" target="_blank"
  - href="https://calendly.com"           → href="https://calendly.com/the808aigroup/15min" target="_blank"
  - href="#contact" on CTA buttons        → href="https://calendly.com/the808aigroup/15min" target="_blank"

NOTE: tel: links in the footer contact section (plain text, not CTA buttons) are preserved.
We identify CTA buttons by their surrounding context (btn-gold, btn-outline, btn-cta classes,
or button text containing Book/Call/Schedule/Strategy/Demo/Get Started/Free Consult).
"""
import re, os, glob

CALENDLY = "https://calendly.com/the808aigroup/15min"
CALENDLY_ATTR = f'href="{CALENDLY}" target="_blank"'

def replace_cta_links(html: str) -> tuple[str, int]:
    """Replace CTA button links with Calendly URL. Returns (updated_html, count)."""
    count = 0

    # 1. Replace href="https://808aigroup.com/#contact" → Calendly
    new_html, n = re.subn(
        r'href="https://808aigroup\.com/#contact"',
        f'href="{CALENDLY}" target="_blank"',
        html
    )
    count += n
    html = new_html

    # 2. Replace href="https://808aigroup.com/#book" → Calendly
    new_html, n = re.subn(
        r'href="https://808aigroup\.com/#book"',
        f'href="{CALENDLY}" target="_blank"',
        html
    )
    count += n
    html = new_html

    # 3. Replace href="https://calendly.com" (bare, no path) → full Calendly URL
    new_html, n = re.subn(
        r'href="https://calendly\.com"(?!\s*target)',
        f'href="{CALENDLY}" target="_blank"',
        html
    )
    count += n
    html = new_html

    # 4. Replace href="#contact" → Calendly (these are always CTA buttons in our pages)
    new_html, n = re.subn(
        r'href="#contact"',
        f'href="{CALENDLY}" target="_blank"',
        html
    )
    count += n
    html = new_html

    # 5. Replace tel: links that are inside CTA button elements (btn-gold, btn-outline, btn-cta)
    #    Pattern: <a href="tel:..." class="btn-gold|btn-outline|btn-cta|btn-*">
    #    We match <a ... href="tel:..." ... class="btn-..."> or <a class="btn-..." href="tel:...">
    def replace_tel_in_cta(m):
        nonlocal count
        tag = m.group(0)
        # Only replace if this is a CTA button (has btn- class)
        if re.search(r'class="[^"]*btn-', tag) or re.search(r"class='[^']*btn-", tag):
            new_tag = re.sub(r'href="tel:[^"]*"', f'href="{CALENDLY}" target="_blank"', tag)
            if new_tag != tag:
                count += 1
                return new_tag
        return tag

    # Match full <a ...> opening tags
    html = re.sub(r'<a\s[^>]*href="tel:[^"]*"[^>]*>', replace_tel_in_cta, html)

    return html, count


# Files to process
geo_ts_files = sorted(glob.glob("/home/ubuntu/808aigroup/client/src/geo-pages/*.ts"))
home_html = "/home/ubuntu/808aigroup/client/public/home.html"
geo_source_files = sorted(glob.glob("/home/ubuntu/808aigroup/geo-pages-source/*.html"))

all_files = geo_ts_files + [home_html] + geo_source_files

total_replacements = 0
for fpath in all_files:
    content = open(fpath, encoding='utf-8').read()
    updated, n = replace_cta_links(content)
    if n > 0:
        open(fpath, 'w', encoding='utf-8').write(updated)
        print(f"✅ {os.path.basename(fpath)}: {n} replacement(s)")
        total_replacements += n
    else:
        print(f"   {os.path.basename(fpath)}: no changes needed")

print(f"\n📊 Total: {total_replacements} CTA links updated across {len(all_files)} files.")
