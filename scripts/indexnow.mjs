// Notifies IndexNow (Bing, Yandex, Seznam, Naver; Bing also feeds ChatGPT
// search) about every URL in the live sitemap after a deploy, so new and
// updated pages are recrawled quickly. Google does not use IndexNow; it reads
// the sitemap submitted in Search Console.
const host = "wajahatalinaqvi.github.io";
const key = "92f8127288ce30c23bfbc57c6636c716";
const sitemap = await fetch(`https://${host}/sitemap.xml`).then((r) =>
  r.text(),
);
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host,
    key,
    keyLocation: `https://${host}/${key}.txt`,
    urlList,
  }),
});
console.log(
  `IndexNow: submitted ${urlList.length} URLs → HTTP ${response.status}`,
);
// 200/202 = accepted. Anything else is reported but never fails the deploy.
