# V8 page source

Run `node scripts/v8-source/build.mjs` to compare the assembled page with the committed HTML and the approved M10 SHA-256. Add `--write` to regenerate the page after the digest check succeeds. The command writes to apps/web/vaos-v8.html only in this explicit mode.

Edit the shell, stylesheet, runtime and JSON here. The runtime placeholders are replaced with raw JSON before syntax validation. Preserve whitespace and LF endings. Any intentional receipt change needs separate design approval and corresponding updates to the existing V8 receipt tests. Keep these source fragments out of the web root.
