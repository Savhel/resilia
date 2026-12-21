import { readFileSync, writeFileSync, readdirSync } from "node:fs";
let files = readdirSync("dist/assets");
const read = (prefix) =>
  readFileSync(
    "dist/assets/" +
      files.find((x) => x.startsWith(prefix) && x.endsWith(".js")),
    "utf8",
  );
let url =
  "URL.createObjectURL(new Blob([" +
  JSON.stringify(read("worker")) +
  '],{type:"text/javascript"}))';
let js = read("index").replace(
  /new URL\(["']\/assets\/worker-[^)]*\)/,
  () => url,
);
js = js.replace(')),{type:"module"})', ")))");
if (!js.includes("new Blob([") || js.includes("/assets/worker-"))
  throw Error("Worker externe");
let css = readFileSync(
  "dist/assets/" + files.find((x) => x.endsWith(".css")),
  "utf8",
);
writeFileSync(
  "RESILIA.html",
  readFileSync("index.html", "utf8")
    .replace(/<link[^>]+>/, () => "<style>" + css + "</style>")
    .replace(
      /<script.*?<\/script>/,
      () =>
        '<script type="module">' +
        js.replaceAll("</script", "<\\/script") +
        "</script>",
    ),
);
