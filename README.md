# 北岸分拣中心用电日报

独立的能耗看板开发题，含原始委托、合成输入、完整离线成品和可复核的评分表。单点缺读横跨两个电价时段，估读必须分别计费。另有旧版读数和表计回退。

[下载单目录 ZIP](./energy-02100.zip)　·　[使用与授权](./energy-02100/README.md)　·　[题面](./energy-02100/candidate/brief.md)　·　[验收单](./energy-02100/evaluation/rubric.md)　·　[运行记录](./energy-02100/evaluation/observations.txt)

下载后解压，直接用浏览器打开 `energy-02100/reference/index.html`。不依赖服务器、外部资源或第三方库。自动复测需要 Node.js 20 或以上版本。

```sh
cd energy-02100
node evaluation/verify.cjs
```

ZIP 内 16 个文件与仓库的同名目录逐字节相同。单独发题时只发 candidate 目录。

ZIP SHA-256　`f8d52e3366b9341a4a228952a85bb596c34cc80f6eeb97b9cff1b2794e1dd8d7`
