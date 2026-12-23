# Copywriter Checklist

Review article, webpage and website drafts in a local Obsidian sidebar. Check metadata, heading structure, readability, keyword coverage, links and images as you write.

## Get started

1. In a Markdown note's Properties, set `content_type` to `article`, `webpage` or `website`.
2. Click the pencil ribbon icon or run **Copywriter Checklist: Open sidebar**.
3. Add the fields you need. **Settings → Copywriter Checklist → Copy note properties** copies a starter block. Paste it at the top of a note in Source mode. If the note already has Properties, add only the missing lines inside the existing block.
4. Use **Pin sidebar** to reopen the checklist when you return to this draft.

| Property | Purpose |
| --- | --- |
| `content_type` | `article`, `webpage` or `website` |
| `title_tag`, `meta_description` | Search result metadata |
| `url` | Full page URL; used for slug and same-site link checks |
| `primary_keyword`, `secondary_keywords`, `local_keywords`, `topical_keywords` | List of phrases, one phrase per item |
| `category`, `category_tags` | Optional category and tag metadata |
| `word_goal` | Optional numeric word goal for this draft |
| `word_count` | Body word count, filled when automatic updates are enabled |

Click a keyword or finding to jump to its source. Keyword counts include published metadata and common wording variations. The score summarizes the checklist benchmarks, which you can change in settings.

## Note changes and privacy

Analysis runs locally. The plugin sends no note content or telemetry and does not fetch remote images. By default it does not update word properties. To use live counts in Bases, enable **Update word count properties** in settings. This writes `word_count` and `word_goal` on eligible drafts and migrates an older `word_count_goal` property when present. Placing or moving a bookmark adds or moves a marker in that note.

## Compatibility and development

This release targets desktop Obsidian 1.10.6 and later. Bookmark dragging uses a mouse. No other plugin is required.

Run `npm run build` to generate `main.js` and `npm test` to run the test suite (Node.js 18 or later). To run the optional companion integration tests, set `COPYWRITER_COMPANION_BUNDLE` to a built Manuscript Checklist `main.js`.

Report bugs through the repository's Issues tab. Include your Obsidian version, operating system, and steps to reproduce. Use a fictional or redacted example if a note is involved.

MIT © 2026 Kimber Severance. See [LICENSE](LICENSE).

## Whole websites in one note

Set `content_type: website`. Each H1 names a webpage; H2 is that page’s actual H1, H3 its H2, and H4 its H3. H1 page labels and page metadata are excluded from body counts. Each webpage has its own collapsible sidebar section with a SERP preview and its metadata, structure, content, link and image checks. The overall score covers all pages and site keyword coverage.

Below each page name, before its first content heading, add a two-column metadata table or labeled lines: `Title Tag:`, `Meta Description:` (or `Meta Desc:`), and `URL:` or `Slug:`. A full URL on one page provides the site hostname for other pages with relative slugs. You can also set the site URL in the note’s `url` property. Escape title pipes as `\|` in a table.

Add optional `Keywords:` per page. Separate phrases with `<br>` or semicolons; labeled lines also accept a following bullet list. The first phrase is primary and the rest secondary. Commas stay within a phrase such as `Riverton, OH`. These phrases appear in that page’s Keywords dropdown and are checked for coverage on that page. Keyword declarations themselves never count as mentions.

`primary_keyword`, `secondary_keywords`, `local_keywords`, and `topical_keywords` in Properties are website-wide. Website keyword counts include content and page metadata. A page without assigned keywords is not required to repeat a site-wide primary keyword in its title, H1 or lede. Webpage length, structure, link, image and readability benchmarks apply independently to each page. Site keyword density is computed across the website. Page keyword density is shown for reference; page assignments require coverage rather than separate density targets.

When automatic word properties are enabled, `word_count` is the sum of page content. Website mode does not invent or replace a whole-site `word_goal`; existing values remain intact. Word-count checks use the configured webpage range independently for every page.

See [Website starter template](templates/Website.md) for table and labeled-line examples.

Each website page has a full Keywords dropdown showing its assigned primary/secondary phrases, their local mention counts and density, and editor highlighting controls. Property-defined keyword coverage, including local keywords, remains in the separate Site Keywords dropdown.

The website-wide dropdown is named **Site Keywords** and contains only keywords configured in note Properties. Keywords assigned in page metadata stay in that page’s **Keywords** dropdown.

Keyword checks appear directly after Metadata in single-page drafts and within each website page. Settings use the same order.
