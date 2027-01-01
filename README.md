# 捏捏治愈屋

**源码公开 · 仅限个人游玩 · 禁止商用**

[打开捏捏创作室](https://tingcong-zhang.github.io/nienie-crunch-play/studio/) · [试捏四色爆珠猫爪](https://tingcong-zhang.github.io/nienie-crunch-play/studio/#toy=NN2-AgEACQcBAQEAAQQAAf_pzwHkU3oEUACo9QEnv8oFcACo9QH_wUkGj_-o9QGma_8Hr_-o9QH7ZZqGLw) · [个人游玩许可](./LICENSE)

捏开脆壳、划破果珠，或者把双色奶糖拉开再折回。进入「材质 DIY」可以用照片做造型，给外壳、夹层和内芯分别上色，再摆上不同的爆珠。

## 自己玩，或分享给朋友

- 打开网页就能玩。离线游玩可下载 [创作室单文件](./studio/index.html)，用浏览器打开。
- 点击「分享」把自己的玩具发给朋友。照片造型的链接较长，聊天软件截断链接时可以发送游戏导出的配方文件。
- 收到配方后，进入「图鉴 → 配方 → 导入配方」。分享内容包含裁剪后的图案，请只使用有权分享的图片。

## 许可范围

允许个人免费游玩和使用游戏内的 DIY 功能，允许向亲友免费分享官方链接、配方和游戏导出的可玩文件。禁止商业使用，包括销售、广告变现、商业引流以及集成到商业产品。未经授权也不得自行公开部署、上架或运营。

代码公开供查阅。项目采用[自定义个人游玩许可](./LICENSE)，不提供通用开源授权。第三方素材及玩家自行上传的内容归各自的权利人所有。

## 源码与版本

- [创作室源码](./source/) 包括材质模拟、声音、界面、调色、照片造型和配方分享。
- [随心捏](https://tingcong-zhang.github.io/nienie-crunch-play/craft/) 和 [材质工坊](https://tingcong-zhang.github.io/nienie-crunch-play/) 保留了早期玩法，各版网页都内置了可读源码和运行资源。

个人在本机重新构建创作室时，保留仓库中的 `studio/index.html`，在仓库根目录运行 `node source/build.cjs`。脚本复用该网页内嵌的游戏资源，生成 `studio-local.html`，无需安装额外依赖。

## 抖音小站版本

- [V14 原色少珠版本归档](./douyin/v14/)：独立手机端运行资源与有效源码、版本说明。原网页版不变。
