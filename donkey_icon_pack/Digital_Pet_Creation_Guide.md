# 基于 AI 视频流的数字桌宠制作 SOP (Standard Operating Procedure)

这是一个极具极客精神和实操性的野路子！
**您的直觉非常准**——利用“图生视频”（Image-to-Video）AI 模型让静图动起来，接着提取关键帧合成**精灵图（Sprite Sheet）**，是目前独立游戏开发者和个人开发者中非常流行的“降维打击”工作流。

以下是实现“自动打工人小驴”桌面桌宠的完整操作指南与工具链推荐：

---

## 🛠️ 第一阶段：物料准备与视频生成 (AI 视频流)

### 1. 绿幕化原图
要让后面的抽帧和抠图更完美，您需要给小驴换一个纯色的“绿幕”（Chroma Key Green）背景，而不是现在的橙色渐变/实心底。
*   **工具**：Photoshop、在线抠图工具（如 remove.bg）
*   **操作**：保留极简的线条和主体，将背景替换为纯绿色（Hex: `#00FF00`），并擦除周围那滴汗水周围的复杂高光。

### 2. 图生视频 (Image-to-Video)
现在市面上有许多可以直接“让图片动起来”并保持高度一致性的工具。
*   **推荐工具**：
    *   **可灵 (Kling) / 剪映 Dreamina**（国内访问方便，非常擅长理解大动作）
    *   **Runway Gen-3 Alpha** / **Pika**（海外，对材质和物理运动理解极佳）
    *   **Live2D Cubism**（如果你想手动绑骨骼，这是传统且最完美的方案，但有学习成本）
*   **Prompt 示例**：
    > "A 2D flat vector cartoon donkey is whipping its own back with a small whip. The donkey has a funny terrified expression with sweat dropping. Continuous loopable animation, simple flat lighting, green screen background."
*   **操作策略**：只需生成 2~3 秒的循环（Loop）视频即可，不用太长！

---

## ✂️ 第二阶段：视频抽帧与抠图 (帧序列提取)

拿到 3 秒左右的视频（通常是 30fps 或 24fps，即 70~90 张图），我们需要将其拆为了单张图片。

### 1. 视频抽帧 (Video to Frames)
*   **推荐工具**：`FFmpeg` (最强大的命令行工具) 或 `EZgif.com` (在线工具)
*   **FFmpeg 命令行示例**：
    如果你装了 FFmpeg，在一个终端运行这句就能提取出序列图（设定一秒提取 10 帧就够用）：
    ```bash
    ffmpeg -i donkey_whip.mp4 -vf fps=10 frame_%04d.png
    ```

### 2. 批量去背景 (Remove Green Screen)
*   **推荐工具**：`Rembg` (开源 Python 库) 或任何提供批量“绿幕抠图 / 颜色键控”的软件。
*   **操作**：将这几十张带有绿幕的 `frame_0001.png` 批量去掉绿色变透明。

---

## 🧩 第三阶段：合成精灵图 (Sprite Sheet) 并应用

散落的一堆 PNG 没法直接用进软件里，我们需要把它们像拼图一样贴成一张大图（即 Sprite Sheet 图灵图）。

### 1. 生成 Sprite Sheet
*   **推荐工具**：**TexturePacker** (业界标杆，有免费版), **Aseprite** (带导出功能), 或者在线工具像 **Free Texture Packer**。
*   **操作**：将所有透明底的帧序列导入，工具会自动将它们紧密排列成一张 1024x1024 或更大的一整张图（并且附带一份 `.json` 或 `.css` 文件用来记录每一帧的位置）。

### 2. 在应用代码中实现桌宠
拿到精灵图后，在你的 Web 端、桌面应用（Electron / Tauri）中让它动起来就异常简单了：
*   **前端 CSS 方案 (CSS Steps)**：通过改变 `background-position` 来播放动画。
    ```css
    .donkey-pet {
        width: 100px;
        height: 100px;
        background-image: url('donkey_sprite_sheet.png');
        animation: play 1s steps(10) infinite; /* 10帧的循环动画 */
    }
    @keyframes play {
        100% { background-position: -1000px; /* 精灵图总宽度 */ }
    }
    ```
*   **进阶场景互动**：你可以通过 JS 监听任务列表的状态（比如勾选了一个任务），然后切换 CSS 的 class（例如从 `.donkey-idle` 切换到 `.donkey-celebrate`），去调用同一张精灵图里不同的位置帧。

---

## ⚠️ 避坑指南总结
1. **AI 闪烁问题**：目前 AI 视频虽然厉害，但 2D 矢量图非常容易在每一帧的线条粗细上产生“闪烁（Flickering）”和变形。如果 AI 生成的不可用，建议退回传统方案：把生成好的源图用 PS 把“手”、“头”、“身体”拆分成 3 个图层，在代码里直接写 CSS 摇摆动画。
2. **性能优化**：桌宠切忌用超高清原图做大量动画帧，请确保抽帧合成后的精灵图总大小控制在 2MB 以内！
