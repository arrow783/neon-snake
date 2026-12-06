# git 命令速查表

> 按"什么时候用"分组，不是按字母排。危险度：🟢 安全 · 🟡 小心 · 🔴 危险（可能丢东西）

## 三个必须理解的词

| 词 | 意思 | 类比 |
| --- | --- | --- |
| **暂存区**（staging） | `add` 之后、`commit` 之前的中转站 | 购物车 |
| **提交**（commit） | 一个带哈希指纹的快照 | 结账小票 |
| **HEAD** | "我现在站在哪儿"的指针 | 你脚下的位置 |

---

## 一、一次性设置

| 命令 | 意思 | 危险度 |
| --- | --- | --- |
| `git config --global user.name "名字"` | 设置提交署名（每台机器一次） | 🟢 |
| `git config --global user.email "邮箱"` | 设置提交邮箱 | 🟢 |
| `git init` | 把当前文件夹变成 git 仓库（生成 `.git`） | 🟢 |

> `.gitignore` 不是命令，是一个文件：里面写要忽略的路径（如 `setup/`）。

## 二、日常循环（用得最多）

| 命令 | 意思 | 危险度 |
| --- | --- | --- |
| `git status` | 现在什么状态（最该常敲的一条） | 🟢 |
| `git diff` | 看**没 add** 的改动，逐行对比 | 🟢 |
| `git diff --cached` | 看**已 add**（在暂存区里）的改动 | 🟢 |
| `git add <文件>` | 把改动放进暂存区 | 🟢 |
| `git add .` | 把当前目录所有改动放进去 | 🟢 |
| `git commit -m "说明"` | 结账，生成一个版本 | 🟢 |
| `git commit --amend -m "说明"` | 修补**上一次**提交（改说明/补文件），哈希会变 | 🟡 只在没推送时用 |
| `git log --oneline` | 看历史，一行一个提交 | 🟢 |
| `git log --oneline --graph --all` | 看历史 + 分支分叉图 | 🟢 |
| `git show <哈希>` | 看某次提交具体改了什么 | 🟢 |
| `git show <哈希>:<文件>` | 直接看某个历史版本的文件内容 | 🟢 |

## 三、分支

| 命令 | 意思 | 危险度 |
| --- | --- | --- |
| `git branch` | 列出分支，`*` 是当前所在 | 🟢 |
| `git branch -v` | 列出分支 + 各自最后一条提交 | 🟢 |
| `git switch <分支>` | 切换分支（整个文件树跟着换） | 🟢 |
| `git switch -c <分支>` | 新建一个分支并切过去 | 🟢 |
| `git merge <分支>` | 把那个分支合进当前分支 | 🟡 可能有冲突 |
| `git branch -d <分支>` | 删除**已合并**的分支 | 🟡 |
| `git branch -D <分支>` | 强制删除（不管有没有合并） | 🔴 |

## 四、撤销

| 命令 | 意思 | 危险度 |
| --- | --- | --- |
| `git restore <文件>` | 丢掉**没提交**的改动，回到上次提交 | 🟡 丢的是你自己没存的 |
| `git restore --staged <文件>` | 把文件从暂存区拿出来（改动还在） | 🟢 |
| `git reset --hard HEAD~1` | 抹掉最近一次提交，连改动一起删 | 🔴 本地安全，推过的别用 |
| `git reset --soft HEAD~1` | 撤掉提交，但改动保留在暂存区 | 🟡 |
| `git revert HEAD` | 生成一个"反向提交"来抵消上次（历史不改） | 🟢 协作时的正确姿势 |
| `git merge --abort` | 放弃进行中的合并，回到合并前 | 🟢 冲突时的逃生舱 |
| `git stash` | 把改动暂存进抽屉，工作区变干净 | 🟢 |
| `git stash pop` | 从抽屉里取回 | 🟢 |

## 五、远程（以后再说）

| 命令 | 意思 |
| --- | --- |
| `git remote add origin <地址>` | 关联一个远程仓库 |
| `git push -u origin main` | 把 main 推上去，并记住这个默认 |
| `git push` | 以后直接推 |
| `git pull` | 拉取远程的新提交 |
| `git clone <地址>` | 把别人的仓库整个下载下来 |

---

## 输出怎么读

| 你看到 | 含义 | 要不要管 |
| --- | --- | --- |
| `warning: ...` | 警告 | **不用管** |
| `error: ...` / `fatal: ...` | 真出错了 | 必须处理 |
| `hint: ...` | 建议 | 可看可不看 |
| `[main abc1234] 说明` | 提交成功 | 成了 |
| `nothing to commit, working tree clean` | 没有改动 | 正常 |
| `Unmerged paths` / `both modified` | 有冲突没解决 | 必须处理 |

### 冲突标记

```
<<<<<<< HEAD
    你当前分支的版本
=======
    被合并分支的版本
>>>>>>> 分支名
```

**解决 = 删掉这三行标记，留下你要的内容，然后 `git add` + `git commit`。**
文件里绝不能残留任何一行标记。

---

## 我踩过的坑（真实记录）

| 现象 | 原因 |
| --- | --- |
| `Please tell me who you are` | 没配 `user.name` / `user.email` |
| `fatal: not a git repository` | 终端不在仓库目录里（`pwd` 看看） |
| `git status` 能用但仓库不在本目录 | git 会**往上**找仓库，用 `git rev-parse --show-toplevel` 查真根目录 |
| `bad revision` / `pathspec did not match` | 文件名或哈希写错，`ls` 确认 |
| 终端里出现 `HELP -- Press RETURN for more` | 进了 `less` 分页器，按 `q` 退出（**别按回车**） |
| 想查帮助却被分页器困住 | 用 `git add -h`（简短），或 `git help -w add`（浏览器打开） |
| `Your local changes would be overwritten by checkout` | 有未提交改动，先 `commit` 或 `stash` 再切换 |
| `There is no merge to abort` | 合并已经完成了，没有"进行中"的合并 |
| 粘命令后报"一元运算符 -- 后面缺少表达式" | 把**说明文字**当命令粘进了终端（`--xxx` 被当运算符） |

---

## 一条命令我不会忘

```powershell
git status
```

**任何不确定的时候，先敲它。** 它永远告诉你：你在哪个分支、有哪些改动、哪些已暂存、有没有冲突。90% 的困惑看一眼 `status` 就解决了。
