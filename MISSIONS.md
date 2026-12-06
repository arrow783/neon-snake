# git 闯关手册 · 给 NEON SNAKE 项目

> 规则：**命令全部你自己敲，我不代手。** 每完成一关，把终端输出贴给我，我给你判对错、解释每一行的意思。
> 敲错了不要紧，git 基本不会因为敲错命令毁掉你的文件——真毁了也有第 6 关。

---

## 第 0 关：打开终端，进到项目文件夹

**目标**：让终端停在 `default-workspace` 这个目录。

最省事的方法（三选一）：

1. **文件资源管理器**：地址栏输入 `C:\Users\zd704\Documents\deepseek-harness\default-workspace` 回车 → 在地址栏里直接敲 `wt` 或 `powershell` 回车，终端会在这个目录打开。
2. **VS Code**：文件 → 打开文件夹 → 选 `default-workspace` → 按 `` Ctrl+` `` 打开终端。
3. 自己打开 Windows Terminal，然后 `cd "C:\Users\zd704\Documents\deepseek-harness\default-workspace"`。

**验收**：敲下面两条，看到文件列表（`neon-snake.html` `README.md` `test.js` `setup`）就对了。

```powershell
pwd
ls
```

> `pwd` = 我在哪。`ls` = 这里有啥。（Windows 里 `dir` 也能用，但 `ls` 更通用，Linux/Mac 一样）

---

## 第 1 关：让 git 知道你是谁

**为什么**：每次提交都会盖上"谁改的"的章。没配置就直接撞墙：`Please tell me who you are`。这是新手第一大坑。

```powershell
git config --global user.name "你的名字"
git config --global user.email "你的邮箱"
```

**验收**：这两条能原样打印回来

```powershell
git config --global --get user.name
git config --global --get user.email
```

> 邮箱用你以后要注册 GitHub 的那个，这样提交记录能对上号。本地仓库不校验邮箱真假。

---

## 第 2 关：建仓库 + 把垃圾挡在门外

**为什么**：`git init` 是在这个文件夹里放一个 `.git` 的黑盒，从这一刻起 git 开始记你的账。但你的文件夹里有个 `setup/` 是装环境留下的本机日志，**不该进版本库**——这正是 `.gitignore` 的用武之地。

```powershell
git init
git status
```

你会看到几个红色的 `untracked files`，除了 `setup/`，还有 `neon-snake.html`、`README.md`、`test.js`、`MISSIONS.md`。

现在创建忽略名单（二选一）：

```powershell
notepad .gitignore
```
弹出记事本，输入下面这一行，**存盘后关掉记事本**（关掉终端才会继续）：
```
setup/
```

或者不打开记事本，直接写：
```powershell
Set-Content .gitignore "setup/"
```

**验收**：再敲 `git status`，`setup/` 消失了，只剩那 4 个文件 + 新出现的 `.gitignore`。

> 为什么不是"把 setup 删掉"？因为它对你有用，只是**不属于这个项目**。忽略比删除干净。

---

## 第 3 关：第一次提交

**为什么**：理解**暂存区**——git 不是"自动备份"，它是"你挑好东西放购物车（add），再一次性结账（commit）"。这个中间层是 git 最有价值的设计，也是最反直觉的地方。

```powershell
git add .
git status
```

**验收**：文件名从红色变成绿色，标题变成 `Changes to be committed`。红色=没进购物车，绿色=已进。

```powershell
git commit -m "feat: 霓虹贪吃蛇初版"
git log --oneline
```

**验收**：看到一行 `xxxxxxx feat: 霓虹贪吃蛇初版`。

> `-m` 后面是提交说明。写清楚"干了什么"，因为三个月后你会回来骂写"update"的那个人——那个人就是你自己。

---

## 第 4 关：亲手改代码 → 看 diff → 提第二版（这就是 vibe coding 的循环）

**目标**：把游戏调快一点，并且**看见自己改了什么**。

1. 用 VS Code 打开 `neon-snake.html`，`Ctrl+F` 搜 `BASE_TICK = 132`，把 `132` 改成 `100`，存盘。
2. 刷新浏览器（`F5`），玩一把——明显更快了。
3. 回到终端：

```powershell
git diff
```

**验收**：你只改了一个数字，但 diff 会告诉你它在**哪一行**、**从什么改成什么**（`-` 是旧、`+` 是新）。

```powershell
git add neon-snake.html
git commit -m "tune: 开局速度 132 -> 100"
git log --oneline
```

**验收**：历史里有两行了。

> 以后你说一句"太快了"，我改代码；你 `git diff` 一眼就知道我到底动了哪里、有没有顺手改坏别的东西。**这就是 vibe coding 里你不丧失控制权的方式。**

---

## 第 5 关：分支 = 平行世界

**为什么**：想试试改配色，又怕把能玩的版本弄坏？开个分支，在另一个世界乱来，满意了再合并回来。

```powershell
git switch -c color/ocean
```

在这个新世界里，改 `neon-snake.html` 第 10、11 行：

```
--cyan:#00ffd2;   →   --cyan:#4dd2ff;
--pink:#ff2d95;   →   --pink:#ffb84d;
```

刷新浏览器，变成海蓝色系了。提交它：

```powershell
git add neon-snake.html
git commit -m "style: 换成海蓝配色"
```

现在见证魔法——**切回主线**：

```powershell
git switch main
```

打开浏览器刷新：配色**变回原来的青色**。文件真的变了，不是障眼法。

```powershell
git merge color/ocean
git log --oneline --graph --all
```

**验收**：merge 之后配色回来了，`--graph` 能看到两条线汇成一条。

> `switch` 不是"切换文件夹"，是**切换整个文件树**。这是分支最反直觉、也最爽的地方。

---

## 第 6 关：后悔药（这关最重要）

三种"撤销"，对应三种不同的灾难：

**① 改了文件但还没提交，想全部丢掉**

随便在 `neon-snake.html` 里乱敲几个字符，存盘，然后：

```powershell
git restore neon-snake.html
```

**验收**：文件恢复原样。`git status` 干净了。

**② 已经提交了，想撤掉最近这一次**

```powershell
git log --oneline          # 先看清历史，记下最上面那条
git reset --hard HEAD~1
git log --oneline          # 最近一次消失了，文件也退回去了
```

> ⚠️ `reset --hard` 是**真的抹掉**，本地个人项目随便用；但如果这个仓库已经推给别人了，别人会炸。

**③ 已经提交、也已经推给别人了，只能"反向提交"**

```powershell
git revert HEAD
```

**验收**：历史里多了一条 `Revert "..."`，内容回到上一版，但**历史没被篡改**。

> 记住三档：`restore` 撤未提交 · `reset` 抹本地历史（危险但常用）· `revert` 干净地反向操作（安全）。

---

## 第 7 关：看懂历史

```powershell
git log --oneline --graph --all
git show HEAD --stat
git show HEAD
```

**验收**：你能说出 `HEAD` 是谁、这次提交动了哪几个文件、具体改了哪几行。

> `HEAD` = "你现在在哪儿"的指针。`HEAD~1` = 上一个，`HEAD~3` = 往前三个。

---

## 常见报错对照表

| 你看到的 | 真实原因 | 怎么办 |
| --- | --- | --- |
| `Please tell me who you are` | 第 1 关没做 | 补上 git config |
| `fatal: not a git repository` | 终端不在仓库目录里 | `pwd` 看看在哪，`cd` 回去 |
| `nothing to commit, working tree clean` | 没改东西，或改了没 `add` | `git status` 看看 |
| `error: pathspec 'xxx' did not match` | 文件名拼错了 | `ls` 确认，注意大小写 |
| `git: command not found` | git 没装 / 没进 PATH | 装 git，或重开终端 |
| 一堆 `LF will be replaced by CRLF` | Windows 行尾提示 | **无害，忽略**（你机器已配 `core.autocrlf=true`） |
| 卡在记事本界面 | 不关记事本终端不会继续 | 存盘 → 关掉记事本 |

---

## 毕业标准

不查文档，独立完成这一串，就算入门了：

```
init → status → add → commit → log → diff → branch/switch → merge → restore → reset
```

这 10 个命令覆盖了日常 90% 的 git 使用。剩下的（`push` `pull` `clone` `remote` `stash` `rebase`）等你有远程仓库了再学。

**下一步（等这 7 关过了再说）**：注册 GitHub → 建空仓库 → `git remote add origin <地址>` → `git push -u origin main`。到那一步再来找我，我带你过认证和 SSH key。
