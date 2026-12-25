# 日子里 · 心情日历

适用于 macOS 13 及以上版本，支持 Apple 芯片和 Intel。解压后，将「日子里」拖到「应用程序」并打开。应用使用本地临时签名，未经 Apple 公证。若系统拦截，请确认来源可信后，在「系统设置」→「隐私与安全性」中选择「仍要打开」。

应用直接读取内置的日历页面，可离线使用。文字、心情和待办通过 localStorage 保存，图片通过 IndexedDB 保存。数据保存在这台 Mac 的当前用户下，与浏览器和其他设备上的记录独立。

## 从源码构建

在安装了 Xcode 16 或更高版本及对应命令行工具的 Mac 上，从仓库根目录运行

```sh
bash macos/build.sh
open macos/build/Release/日子里.app
```

脚本会编译两种架构，合并并验证签名，生成可分发的 `macos/build/MoodCalendar.zip`。修改 `calendar/` 中的网页资源后，重新运行脚本即可更新应用。
