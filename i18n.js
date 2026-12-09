// Chinese interface for Gamie. Game titles, creators and descriptions stay as their creators wrote them.
// The app renders English; PB_I18N.apply(root) swaps interface text in place when the language is zh.
(() => {
  // ?lang=zh or ?lang=en (used by the 中文 link on static pages) picks the language and remembers it
  const asked = (location.search.match(/[?&]lang=(zh|en)\b/) || [])[1];
  if (asked) try { localStorage.setItem('pb-lang', asked); } catch {}
  const stored = (() => { try { return localStorage.getItem('pb-lang'); } catch { return null; } })();
  // what the rest of the site would pick: the asked or remembered language, else the browser's
  const rootLang = asked || stored || ((navigator.languages || [navigator.language || '']).some(l => /^zh/i.test(l)) ? 'zh' : 'en');
  // the landing page has a URL per language (/ai-game-generator/ and /ai-game-generator/zh/): the address decides, and it is
  // not remembered, so someone who reads the site in Chinese is not switched over by an English ad link
  const landing = location.pathname.match(/\/ai-game-generator\/(zh\/)?/);
  const lang = landing ? (landing[1] ? 'zh' : 'en') : rootLang;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';

  const MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
  const G = { Action: '动作', Adventure: '冒险', Sim: '模拟', Shooter: '射击', Puzzle: '解谜', Strategy: '策略', Racing: '竞速', Arcade: '街机',
    Sports: '体育', RPG: '角色扮演', Roguelike: 'Roguelike', Flight: '飞行', Platformer: '平台跳跃', Survivor: '幸存者', Other: '其他', Rhythm: '节奏', 'Tower defense': '塔防', Cards: '卡牌', Physics: '物理', Runner: '跑酷',
    Movement: '移动', Feel: '手感', Progression: '成长', Feedback: '反馈', Camera: '镜头', Combat: '战斗', UI: '界面', Audio: '音效', Generation: '生成' };
  const P = { 'Game jam': 'Game Jam', Web: '网页', X: 'X', YouTube: 'YouTube', 'Hacker News': 'Hacker News', Reddit: 'Reddit', 'itch.io': 'itch.io', Wavedash: 'Wavedash' };
  const g = s => G[s] || s;
  const week = (m, d, y) => `${y ? y + '年' : ''}${MON[m]}月${d}日这一周`;
  const GENRE_RX = '(Action|Adventure|Sim|Shooter|Puzzle|Strategy|Racing|Arcade|Sports|RPG|Roguelike|Flight|Platformer|Survivor|Rhythm|Tower defense|Cards|Physics|Runner|Other)';

  // exact strings (text nodes, attributes, or whole elements; {0} {1} keep the element's own links)
  const D = {
    // create hub (2026-11-26 restructure)
    // create hub prompt box + home (2026-11-26 rebuild)
    'Make a game by describing it': '<em>说出来</em>，就是一款游戏',
    'Say it. Play it.': '说一句，<em>做一款游戏</em>',
    'The AI asks you three questions, then builds a first version you can play. Keep changing it by chatting.': '先问你三个问题，再做出能玩的第一版。之后在对话里接着改。',
    'You see the price before anything is charged.': '扣费前会先告诉你价格。',
    'The AI plans it with you, writes it, tests it, and keeps changing it as you chat. When it is ready, publish it to Gamie.': 'AI 先和你一起规划，再写出来、自动试玩，你在对话里说怎么改它就怎么改。做好了一键发布到 Gamie。',
    'Describe your game: what you do, how you win, how it looks…': '描述你的游戏：玩家做什么、怎么赢、长什么样……',
    'Or start from a genre': '或者从一个类型开始', 'Planning is free. You see the price of a new game before you start.': '规划免费。做新游戏之前会先告诉你价格。',
    'Both': '都要', 'Start planning': '开始规划', 'Try': '试试', 'Platform': '平台', 'Orientation': '方向', 'Mode': '模式',
    'A neon snake that leaves a glowing trail': '一条留下发光轨迹的霓虹贪吃蛇', 'A one-button runner where you jump to the beat': '跟着节拍跳的单键跑酷', 'A cozy marble maze you tilt to roll': '倾斜木板让弹珠滚动的治愈迷宫', 'A top-down space shooter with a boss': '有 Boss 的俯视角太空射击',
    'Describe a game. Play it right away.': '描述一款游戏，马上就能玩。', 'The AI plans it with you, writes it and tests it. Keep changing it by chatting, then publish it here.': 'AI 和你一起规划、写好并试玩。在对话里接着改，做好了发布到这里。',
    // open source credits (2026-11-26 rebuild)
    // server messages: display name, leaderboard, saves (2026-11-27)
    'Use 2 to 30 characters.': '用 2 到 30 个字符。', "Use letters, numbers, spaces and . _ ' - only.": "只能用字母、数字、空格和 . _ ' -。", 'That name is reserved. Pick another one.': '这个名字被保留了，换一个吧。',
    "That isn't a valid score.": '这不是有效的分数。', 'Saves must be 16 KB or less.': '存档不能超过 16 KB。', 'A save must be JSON.': '存档必须是 JSON。',
    // server messages and page strings: moderation (2026-11-27)
    'Only moderators can do this.': '只有审核员能这样做。', 'This game is already hidden.': '这款游戏已经下架了。', 'Only a hidden game can be restored.': '只有已下架的游戏能恢复。',
    'Unknown action.': '未知操作。', 'No game with that id.': '没有这个 id 的游戏。', 'No account with that id.': '没有这个 id 的账号。', "A moderator account can't be blocked.": '审核员账号不能被封禁。',
    "Your account can't publish games right now.": '你的账号暂时不能发布游戏。', "A moderator took this game down, so it can't be published again.": '审核员下架了这款游戏，它不能再发布。',
    'That generation has finished and its result is no longer kept. Try again.': '这次生成早已结束，结果没有保留。再试一次吧。', 'The generation was interrupted on our side. Try again.': '生成在我们这边中断了，再试一次吧。', 'This took too long and was stopped. Try a smaller change.': '生成时间太长，已经停止。试试改小一点。',
    'Looking at your reference image': '正在看你的参考图',
    "A code was just sent. Wait a moment before asking again.": "验证码刚发过，稍等一会儿再要。",
    "Bad request.": "请求有误。",
    "Could not send the email. Try again.": "邮件没能发出去，请再试一次。",
    "Could not start checkout. Try again.": "无法打开付款页面，请再试一次。",
    "Email sign-in is not set up yet.": "邮箱登录还没开通。",
    "Enter a valid email address.": "请输入有效的邮箱地址。",
    "Missing the game file.": "缺少游戏文件。",
    "No asset with that name.": "没有这个名字的素材。",
    "Not allowed from a game.": "游戏里不能这样操作。",
    "Not enough credits for a change this big. Top up and try again.": "credits 不够做这么大的改动，充值后再试。",
    "Not enough credits for this. Top up to continue.": "credits 不够了，充值后继续。",
    "Planning is free, but you need enough credits to build the game. Top up to continue.": "规划免费，但余额要够做这款游戏。充值后继续。",
    "Not found.": "找不到。",
    "Payments are not set up yet.": "付款还没开通。",
    "Project not found.": "找不到这个项目。",
    "Save the project before generating.": "请先保存项目再生成。",
    "Say what's wrong with this game.": "请说明这款游戏有什么问题。",
    "Send JSON.": "请求格式不对。",
    "Send the game's HTML.": "请发送游戏的 HTML。",
    "Sign in to continue.": "请先登录。",
    "Sign in to use this model.": "登录后才能用这个模型。",
    "Something went wrong. Try again.": "出了点问题，请再试一次。",
    "That code has expired. Ask for a new one.": "验证码过期了，请重新获取。",
    "That code is not right.": "验证码不对。",
    "That request is too long.": "这条请求太长了。",
    "That version isn't saved yet. Wait a moment and try again.": "这个版本还没保存好，稍等一下再试。",
    "The change didn't fit and there aren't enough credits to rewrite the whole file. Top up and try again.": "改动没能套上，剩下的 credits 也不够重写整个文件。充值后再试。",
    "The cover image is not valid. Try taking it again.": "封面图无效，请重新截取。",
    "The current game is too big to edit.": "当前游戏太大，没法修改。",
    "The game file is too big to publish (400 KB at most).": "游戏文件太大，无法发布（最大 400 KB）。",
    "This chat is too long to save.": "对话太长了，存不下。",
    "This game file is too big.": "游戏文件太大了。",
    "This model isn't available here yet.": "这里还不能用这个模型。",
    "This model isn't offered in your region.": "你所在的地区用不了这个模型。", "Making games is paused on our side for a moment. Try again later.": "我们这边暂停了生成，请稍后再试。",
    "This needs a Gamie access token (pbk_…). Make one in the studio: account menu → Access tokens.": "需要 Gamie 访问令牌（pbk_…）。在工作室的账号菜单 → 访问令牌里创建。",
    "This project has too many versions. Start a new one.": "这个项目的版本太多了，新开一个吧。",
    "Token not found.": "找不到这个令牌。",
    "Too many requests. Try again in a minute.": "请求太频繁了，过一分钟再试。",
    "Gamie has reached its daily limit for AI generations. Try again tomorrow (UTC).": "Gamie 今天的 AI 生成总量已达上限，明天（UTC 时间）再来吧。",
    "Free fixes are paused for today. Describe the problem in the chat to fix it with credits, or try again tomorrow (UTC).": "今天的免费修复已暂停。可以在对话里描述问题，用 credits 修复；或者明天（UTC 时间）再试。",
    "Today's free trial generations are used up. Come back tomorrow (UTC), or top up to keep going.": "今天的免费试用额度用完了。明天（UTC 时间）再来，或者充值继续。",
    "Temporary email addresses can't sign up. Use an inbox you keep.": "不能用临时邮箱注册，请换一个你长期使用的邮箱。",
    "Too many tries. Ask for a new code.": "试错次数太多，请重新获取验证码。",
    "Unknown model.": "不认识这个模型。", "Unknown model. Pick one from the menu.": "不认识这个模型，请从菜单里选一个。", "This model is unavailable right now. Pick another model.": "这个模型现在用不了，换一个模型吧。", "This model is busy right now. Try again in a minute, or pick another model.": "这个模型现在很忙，一分钟后再试，或者换一个模型。",
    "Versions are out of sync. Reload the project.": "版本不同步，请重新打开项目。",
    "You have too many projects. Delete some first.": "项目太多了，先删掉一些。",
    "Wait for the current generation to finish, or stop it first.": "先等这次生成结束，或者先停止它。",
    'Could not start the generation. Try again.': '生成没能启动，再试一次吧。',
    'Upload an image (PNG, JPEG, WebP, GIF) or a sound (MP3, OGG, WAV, M4A).': '传一张图片（PNG、JPEG、WebP、GIF）或一段音效（MP3、OGG、WAV、M4A）。',
    'Each asset can be at most 1 MB.': '每个素材最大 1 MB。', 'That file is damaged. Try another one.': '这个文件损坏了，换一个试试。',
    'Asset names use a–z, 0–9 and _, start with a letter and are at most 24 characters.': '素材名字只能用 a–z、0–9 和 _，以字母开头，最多 24 个字符。',
    'A project can have at most 30 assets.': '每个项目最多 30 个素材。', "This project's assets would go over 4 MB. Delete some first.": '这个项目的素材会超过 4 MB，先删掉一些。',
    'The reference image must be a PNG, JPEG, WebP or GIF.': '参考图必须是 PNG、JPEG、WebP 或 GIF。',
    'The reference image is too big. Try a smaller one.': '参考图太大了，换一张小一点的。',
    'Game not found.': '找不到这款游戏。', 'Moderation': '审核', 'Loading…': '加载中…', 'Could not load this page': '无法加载这个页面',
    'Open source': '开源致谢', 'Leaderboard': '排行榜',
    'Terms': '服务条款', 'Privacy': '隐私政策', 'Copyright': '版权与下架', 'Copyright and takedowns — Gamie': '版权与下架 — Gamie', 'Terms of Service': '服务条款', 'Privacy Policy': '隐私政策', 'Terms of Service — Gamie': '服务条款 — Gamie', 'Privacy Policy — Gamie': '隐私政策 — Gamie',
    'Made with Gamie': 'Gamie 做的游戏', 'Made with Gamie — Gamie': 'Gamie 做的游戏 — Gamie',
    'Games our AI studio made. Open one to play it and see the prompt behind it.': '我们的 AI 工作室做的游戏。点开就能玩，还能看到做它用的提示词。',
    'Built on open source': '建立在<em>开源</em>之上',
    'The projects Gamie uses, what each one does here, and its license. Thank you to everyone who made them.': 'Gamie 用到的开源项目、在这里的用途和许可证。感谢做出它们的每一个人。',
    'The 3D templates and game-feel demos.': '3D 模板和手感组件的演示。',
    'The Gamie MCP server for coding agents.': '给编程 agent 用的 Gamie MCP 服务器。',
    'Checks the inputs of the Gamie MCP tools.': '校验 Gamie MCP 工具的输入。',
    'The typeface of this site.': '本站使用的字体。', 'The pixel display type.': '像素标题字体。',
    "Each license is kept with the code or text that uses it. Gamie's own site, templates and MCP are open source on {0}.": '每份许可证都和用到它的代码或文字放在一起。Gamie 自己的网站、模板和 MCP 也在 {0} 上开源。',
    'Make a game': '做一款<em>游戏</em>', 'Everything for making web games in one place. The asset makers are free and run in your browser, and every finished game can be submitted to Gamie.': '做网页游戏需要的东西都在这里。素材工具免费、在浏览器里运行，做好的游戏可以提交到 Gamie。',
    'AI game studio · local preview': 'AI 游戏工作室 · 本地预览', 'Describe a game. Play it. Keep changing it.': '描述一款游戏，马上玩，接着改。', 'AI game studio': 'AI 游戏工作室',
    'The AI plans the game with you, writes the whole thing, and you refine it by chatting. Shown only on this computer until accounts and credits are ready.': 'AI 先和你一起规划，再写出完整的游戏，之后用聊天的方式继续修改。账号和点数上线之前，只在这台电脑上显示。', 'Open the studio': '打开工作室',
    'Make the assets': '做素材', 'Free, no account, and what you make is yours.': '免费，不用注册，做出来的东西归你。',
    'Coins, jumps, lasers, explosions. Download a WAV or copy the code.': '金币、跳跃、激光、爆炸。下载 WAV 或复制代码。', 'Characters, ships and items with an idle animation, as a sprite sheet.': '角色、飞船和道具，自带待机动画，导出成精灵表。', 'Short chiptune loops in the mood you pick, made to loop.': '按你选的情绪生成的 8-bit 短曲，可以无缝循环。',
    'Start from a template': '从模板开始', 'Open games with their prompt, mechanics, look and sound. Remake one in your own way.': '开放的游戏，附带提示词、机制、画风和音效。挑一个，按你的想法重做。',
    'For coding agents': '给编程 agent', 'Use Gamie in your own agent': '在你自己的 agent 里用 Gamie', 'Templates, game feel and search inside Claude Code, Cursor or Codex. Free and open source.': '在 Claude Code、Cursor 或 Codex 里直接用模板、手感组件和搜索。免费开源。',
    'Make your own game': '做你自己的游戏', 'Free sound effects, pixel sprites and music loops, open templates and game feel, all in one place.': '免费的音效、像素精灵和音乐循环，还有开放模板和手感组件，都在这里。', 'Start creating': '开始创作',
    'Templates': '模板', 'Developers (MCP)': '开发者（MCP）', 'Toolkit': '工具箱', 'Community picks': '社区精选', 'Community pick': '社区精选', 'Game-making toolkit': '做游戏的<em>工具箱</em>', 'Connect Gamie MCP': '接入 Gamie MCP', 'AI-made web games we think are worth your time, picked by hand and credited to the people who made them.': '我们觉得值得一玩的 AI 网页游戏，由真人挑选，并署上作者的名字。', 'The first picks are on their way.': '第一批精选马上就来。', 'Gamie is picky on purpose. Every game here passes the same bar, and every community pick is chosen by a person.': 'Gamie 是故意挑剔的。这里的每款游戏都过了同一条门槛，每一款社区精选都由真人挑选。', 'How community picks are chosen': '社区精选怎么选', 'A person picks games that stand out for how they look, how they feel to play, or what they try. Every pick says why.': '由真人挑出在画面、手感或创意上出彩的游戏，每一款都会写明为什么。', 'Made something good? Submit it. The best ones go into the community picks, credited to you.': '做出好东西了？提交给我们。最好的会进入社区精选，并署上你的名字。', 'Create a game': '创建游戏', 'Made by players, for players.': '一群玩家，一起做游戏。', 'Share what you made, get feedback, find people to build with, and see what everyone else is making this week.': '分享你做的游戏，听听大家的意见，找人一起做，看看这周别人都做了什么。', 'Join our Discord': '加入 Discord', '© 2026 Gamie · Listed games belong to their creators. We only link and credit.': '© 2026 Gamie · 收录的游戏归作者所有，我们只链接和署名。', 'Create': '创建', 'Developers': '开发者', 'Make a game from one sentence. Play it, change it, share it.': '一句话做出一个游戏。能玩、能改、能分享。', 'Games listed on Gamie belong to their creators. We link to their own pages and show the cover image they publish; nothing is copied or hosted here. Creators can claim or remove a listing at any time.': 'Gamie 收录的游戏属于它们的作者。我们只链接到作者自己的页面、显示作者发布的封面图，不复制也不托管任何内容。作者随时可以认领或要求下架。', 'All creation tools': '全部创作工具',
    // made on Gamie + studio publishing (2026-11-26)
    'Made on Gamie': '在 Gamie 制作', 'New games people made with the AI studio and published.': '大家用 AI 工作室做好并发布的新游戏。',
    'Your published games': '你发布的游戏', 'Games you made in the studio and published.': '你在工作室里做好并发布的游戏。',
    'Nothing published yet': '还没有发布的游戏', 'Publish a game from the studio and it shows up here.': '在工作室里发布游戏后，会出现在这里。',
    'Loading the game…': '正在加载游戏…', 'Remix in the studio': '在工作室里改编', 'Copy link': '复制链接', 'Full screen ↗': '全屏 ↗', 'Edit in the studio': '在工作室里编辑',
    'Share': '分享', 'Post on X': '发到 X',
    'Report': '举报', 'Like': '点赞', 'Liked': '已点赞', 'plays': '次游玩', 'likes': '个赞', 'remixes': '次改编', 'Publish': '发布', 'Published': '已发布',
    'Made with Gamie Create and published by its creator. Games run in a locked-down sandbox and can\'t see your account.': '由作者用 Gamie Create 制作并发布。游戏在严格隔离的沙盒里运行，看不到你的账号。',
    'Or start from a Gamie template': '或者从 Gamie 模板开始',
    // chrome
    'Play': '游戏', 'Make': '制作', 'Creators': '创作者', 'Jam': 'Jam', 'Submit a game': '提交游戏', 'Connect MCP': '接入 MCP', 'Search': '搜索',
    'Search games, creators…': '搜索游戏、创作者…', 'Search games, creators, mechanics…': '搜索游戏、创作者、手感组件…', 'Home': '首页', 'Skip to content': '跳到正文',
    'Search games, creators, mechanics': '搜索游戏、创作者、手感组件', 'Show more': '显示更多',
    // Create (AI game studio)
    "Where will people play it?": "玩家在哪里玩？", "Phone": "手机", "Touch controls, one or two thumbs.": "触屏操作，单手或双手。", "Computer": "电脑", "Keyboard and mouse.": "键盘和鼠标。", "Phone and computer": "手机和电脑", "Works with touch and with a keyboard.": "触屏和键盘都能玩。", "Portrait or landscape?": "竖屏还是横屏？", "Players hold the phone one way for the whole game.": "玩家整局都会这样拿手机。", "Portrait": "竖屏", "Held upright, one thumb.": "竖着拿，单手玩。", "Turned sideways, two thumbs.": "横着拿，双手玩。", "Arcade or levels?": "街机还是关卡？", "Arcade": "街机", "One run, one high score. Every run starts fresh.": "一局冲一个最高分，每局重新开始。", "Levels": "关卡", "A set of levels worth 1 to 3 stars, with progress saved.": "一组关卡，每关 1 到 3 星，保存进度。", "← Back": "← 返回", "What are we building?": "要做一款什么游戏？", "Describe it in your own words. The AI asks three questions and suggests art directions before it writes any code.": "用你自己的话描述。AI 写代码之前会先问三个问题，并给出几种美术风格。", "e.g. a one-button runner where you jump to the beat": "比如：一个跟着节拍跳跃的单键跑酷游戏", "Your game idea": "你的游戏想法", "Game plan": "游戏计划", "Try again": "重试", "The model declined this idea. Try describing it differently.": "模型拒绝了这个想法。换个方式描述试试。", "The plan came back malformed. Try again.": "返回的计划格式不对，请再试一次。", "Undo": "撤销", "Tune": "调参", "Screen": "屏幕", "Any screen": "都可以", "Landscape": "横屏", "Portrait (phone)": "竖屏（手机）", "Controls": "操作", "Keyboard, mouse and touch": "键鼠和触屏", "Keyboard and mouse": "键盘和鼠标", "Touch only": "只用触屏", "Scope": "规模", "One core mechanic": "一个核心玩法", "A bigger game": "更大的游戏", "Changing the game": "正在修改游戏", "Rewriting the whole file": "正在重写整个文件", "Automatic fixes did not solve it. Describe what you see going wrong, or open an earlier version.": "自动修复没能解决。请描述你看到的问题，或者打开之前的版本。", "Create": "创作", "New game": "新游戏", "New": "新建", "Describe a game, or what to change…": "描述一款游戏，或者想改哪里…", "Describe a game, or what to change": "描述一款游戏，或者想改哪里", "Model": "模型", "Make it": "生成", "Version": "版本", "Code": "代码", "Download": "下载", "Ask AI to fix": "让 AI 修复", "Dismiss": "关闭", "Your game shows up here": "你的游戏会出现在这里", "Describe a game on the left. It runs right here, and you can keep changing it.": "在左边描述一款游戏。它会直接在这里运行，你可以一直改下去。", "Studio views": "工作室视图", "Chat": "对话", "Game": "游戏", "What should we make?": "想做什么游戏？", "Describe the game in a sentence or two. The AI writes the whole thing, it runs on the right, and you can ask for changes as often as you like.": "用一两句话描述这款游戏。AI 会写出完整的游戏并在右边运行，你想改多少次都可以。", "Or start from a Gamie recipe": "或者从 Gamie 配方开始", "Open this version": "打开这个版本", "Stop": "停止", "No versions yet": "还没有版本", "Games you make are kept in this browser.": "你做的游戏保存在这个浏览器里。", "Untitled game": "未命名游戏", "Thinking about the game": "正在构思游戏", "Writing the game": "正在写游戏", "Thinking took too long. Trying a quicker version": "想得太久了，换个更快的方式再做一次", "Connecting to the model": "正在连接模型", "Studio server offline": "工作室服务器未连接", "Demo mode": "演示模式", "Offline": "离线", "Could not reach Gamie Create. Is the local server running?": "连不上 Gamie Create。本地服务器开着吗？", "Stopped.": "已停止。", "Something went wrong while generating.": "生成时出了问题。", "Could not save in this browser": "无法保存在这个浏览器里", "Could not load that recipe": "无法加载这个配方", "Real generation is not available here yet.": "这里还不能使用真实模型生成。", "The model is busy right now. Try again in a minute.": "模型现在很忙，请一分钟后再试。", "The model declined this request. Try describing the game differently.": "模型拒绝了这个请求。换个方式描述这款游戏试试。", "The game got too long and was cut off. Ask for a smaller change.": "游戏太长被截断了。请提一个小一点的改动。", "The model did not return a game file. Try again.": "模型没有返回游戏文件，请再试一次。", "Write what you want to make or change.": "写下你想做或想改的内容。",
    // Studio
    "Music loops": "音乐循环", "Short chiptune loops in the mood you pick, made to loop under your game.": "按你选的情绪生成的 8-bit 芯片音乐，可以在游戏里无缝循环播放。", "Mood": "情绪", "Upbeat": "欢快", "Adventure": "冒险", "Spooky": "阴森", "Calm": "平静", "Key": "调", "4 bars": "4 小节", "8 bars": "8 小节", "Play or stop the loop": "播放或停止", "Tempo": "速度", "Drums": "鼓点", "New tune": "换一段", "Loops cleanly: set your audio player to loop and it plays forever. Same settings and seed always give the same tune.": "可以无缝循环：在游戏的音频播放器里打开循环就能一直播放。同样的设置和种子永远生成同一段音乐。", "Music": "音乐", "Studio: music loops": "素材工坊：音乐循环", "Add to pack": "加入素材包", "Your asset pack": "你的素材包", "Saved in this browser. Download it as one zip: files, a manifest and code to load them.": "保存在这个浏览器里。可以打包成一个 zip 下载：素材文件、配置清单和加载代码。", "Add sounds and sprites with \"Add to pack\". They stay in this browser until you download them as one zip.": "用“加入素材包”把音效和精灵收进来。它们会一直保存在这个浏览器里，直到你打包成 zip 下载。", "Download pack (.zip)": "下载素材包（.zip）", "Clear": "清空", "Sprite": "精灵", "Gamie Studio · free · runs in your browser": "Gamie Studio · 免费 · 在浏览器里运行", "Make game-ready assets": "做出<em>能直接用</em>的游戏素材", "Sound effects, pixel sprites and music loops you can drop straight into your game. Everything is made on your device: no account, no upload, no cost, and what you make is yours to use however you like.": "音效、像素精灵和背景音乐循环，做好就能直接放进你的游戏。一切都在你的设备上生成：不用注册、不上传、不花钱，做出来的东西归你，怎么用都行。", "Studio tools": "工坊工具", "Sound effects": "音效", "Pixel sprites": "像素精灵", "Coins, jumps, lasers, explosions. Shape one, then download a WAV or copy the code into your game.": "金币、跳跃、激光、爆炸。调出你要的声音，下载 WAV，或者复制代码放进游戏。", "Characters, ships and items with an idle animation, as a PNG sprite sheet your engine can load.": "角色、飞船和道具，自带待机动画，导出成引擎能直接加载的 PNG 精灵表。", "Loading the studio…": "正在加载工坊…", "It takes a moment the first time.": "第一次打开要稍等一下。", "Use it in your game": "放进你的游戏", "Start a game": "开始做游戏", "Make it here": "在这里做", "Pick a preset or a shape, tweak it until it feels right, and download it.": "选一个预设或形状，调到满意，然后下载。", "Drop it in your project": "放进你的项目", "WAV files and PNG sprite sheets load in Phaser, three.js, Godot or a plain canvas. The copy buttons give you working code.": "WAV 和 PNG 精灵表在 Phaser、three.js、Godot 或普通 canvas 里都能直接加载。复制按钮给你能跑的代码。", "Let your agent wire it up": "让 agent 接进去", "Ask your coding agent to use the files, and add game feel with the Gamie MCP.": "让你的编程助手用上这些文件，再用 Gamie MCP 加上手感。", "Share the game": "分享游戏", "Made something good? Submit it. The best ones go into the weekly picks, credited to you.": "做出好东西了？提交给我们。最好的会进每周精选，并署上你的名字。", "Coming next": "下一步", "One sentence, a whole character": "一句话，一个完整角色", "We are building AI generation for game characters: describe one, get it drawn, animated and given matching sounds in one style. These free tools will stay free.": "我们正在做游戏角色的 AI 生成：描述一个角色，就能得到同一风格的立绘、动画和配套音效。这些免费工具会一直免费。", "Follow along on GitHub": "在 GitHub 上关注进展", "Could not load the studio": "工坊加载失败", "Check your connection and reload the page.": "请检查网络后刷新页面。", "Start from": "从这里开始", "Coin": "金币", "Jump": "跳跃", "Laser": "激光", "Hit": "打击", "Explosion": "爆炸", "Power-up": "升级", "Hurt": "受伤", "Blip": "提示音", "Randomize": "随机", "Mutate": "变一变", "Recent": "最近", "Sounds you make show up here.": "你做的声音会出现在这里。", "Play sound": "播放声音", "Square": "方波", "Saw": "锯齿波", "Triangle": "三角波", "Sine": "正弦波", "Noise": "噪声", "Start pitch": "起始音高", "End pitch": "结束音高", "Length": "时长", "Attack": "起音", "Pitch jump": "音高跳变", "Jump at": "跳变时间", "Wobble": "颤音", "Wobble speed": "颤音速度", "Brightness": "明亮度", "Volume": "音量", "File name": "文件名", "Download WAV": "下载 WAV", "Copy code for your game": "复制游戏代码", "Copy settings": "复制参数", "Sound is not available in this browser": "这个浏览器不支持播放声音", "Creature": "生物", "Ship": "飞船", "Item": "道具", "Palette": "配色", "Random": "随机", "New batch": "换一批", "Generated sprites": "生成的精灵", "Animated preview": "动画预览", "More like this": "多来几个类似的", "Export size": "导出尺寸", "Download sprite sheet": "下载精灵表", "Download PNG": "下载 PNG", "Copy Phaser code": "复制 Phaser 代码", "Copy manifest": "复制配置", "The sheet has 5 frames in a row: 4 for idle and 1 hit flash. Frame size is shown in the manifest.": "精灵表一行 5 帧：4 帧待机动画，1 帧受击闪白。每帧尺寸写在配置里。", "Need sound effects and sprites too? Make them free in Studio →": "还需要音效和像素图？在素材工坊免费做 →", "Sound effects and pixel sprites for your game": "给你的游戏做音效和像素精灵", "Studio: sound effects": "素材工坊：音效", "Studio: pixel sprites": "素材工坊：像素精灵", 'What this game is made of. Take all of it, or just the parts you want.': '这款游戏由什么组成。可以全部拿走，也可以只取你想要的部分。', 'Featured games': '精选游戏', 'Previous': '上一个', 'Next': '下一个', '· remix of {0}': '· 改编自 {0}', 'Dialog': '对话框',
    'Weekly picks': '每周精选', 'Game index': '游戏索引', 'About': '关于', 'All games': '全部游戏', 'Start here': '从这里开始', 'Game feel': '手感组件', 'Recipes': '配方',
    'Claim your profile': '认领主页', 'Respawn ↑': '回到顶部 ↑', 'Back to top ↑': '回到顶部 ↑', 'GitHub ↗': 'GitHub ↗', 'Menu': '菜单', 'Close': '关闭', 'Search games': '搜索游戏', 'Gamie home': 'Gamie 首页',
    'Main': '主导航', 'Quick': '快捷导航', 'Scroll left': '向左滚动', 'Scroll right': '向右滚动', 'Fullscreen': '全屏', 'Restart': '重新开始', 'move': '移动', 'open': '打开', 'close': '关闭',
    'The home of vibe gaming. Play the best AI-made web games, meet the people making them, and make yours feel this good.': 'AI 游戏的主场。玩最好的 AI 网页游戏，认识做出它们的人，也让你的游戏手感更好。',
    'Games listed on Gamie belong to their creators. We link to their own pages and show the cover image they publish; nothing is copied or hosted here. Creators can claim or remove a listing at any time. Gamie MCP is free and open source.':
      'Gamie 收录的游戏属于它们的作者。我们只链接作者自己的页面，展示作者公开发布的封面图，不复制、不托管任何内容。作者可以随时认领或下架。Gamie MCP 免费开源。',
    'Copied': '已复制', 'Opened GitHub in a new tab': '已在新标签页打开 GitHub', 'Please choose an .html file': '选一个 .html 文件',
    // home
    'This week in vibe gaming': '本周精选', 'Read the issue': '阅读本期', 'Past issues': '往期', 'Pick of the week': '本周最佳', 'Showreel': '展示片', 'Gamie at a glance': 'Gamie 概览',
    'Cursor Vibe Jam winners inside': '收录 Cursor Vibe Jam 获奖作品', 'Free and open-source MCP': '免费开源的 MCP',
    'All-time best': '历史最佳', 'The vibe-coded games people keep coming back to: jam winners and the ones that went viral.': '大家玩了又玩的 vibe 游戏：Game Jam 冠军，以及在网上爆火的作品。',
    'New this week': '本周新游戏', 'Fresh from X, game jams and itch. Every card opens the creator’s own page.': '新鲜出炉，来自 X、Game Jam 和 itch.io。',
    'Creators to follow': '值得关注的创作者', 'The people behind the best vibe games right now.': '当下最好的 vibe 游戏背后的人。',
    'Game feel, ready to install': '手感组件，即装即用', 'What a one-line prompt gets wrong. Poke the live demo, then add it to your game by name.': '一句提示词做不好的那部分。先玩玩演示，再按名字加进你的游戏。',
    'Browse by genre': '按类型浏览', 'From the game jams': 'Game Jam 精选', 'Winners and standouts from Cursor Vibe Jam and other AI game jams.': 'Cursor Vibe Jam 和其他 AI 游戏比赛的获奖与出彩作品。',
    'See all': '查看全部', 'For vibe coders · free and open source': '给 vibe coder · 免费开源', 'Make yours feel this good': '让你的游戏也这么好玩',
    'Game feel, recipes and search, inside your own coding agent': '手感、配方和搜索，都在你自己的编程助手里', 'Cursor, Codex, Desktop': 'Cursor、Codex、Desktop',
    'Hit-stop, shake, dodge roll, combos': '打击停顿、震屏、闪避翻滚、连招', 'Open games you can remake': '可以重做的开源游戏', 'Who makes the best vibe games': '谁在做最好的 vibe 游戏',
    'Free': '免费', 'Made one, or found one? Send it in': '自己做的，或者发现的好游戏？发给我们', 'Coming soon': '即将开始', 'Community': '社区', 'Get notified': '提醒我',
    'Our first vibe gaming jam is coming. Make a game with AI, share it as a link, get picked by the community.': '我们的第一届 AI 游戏比赛就要来了。用 AI 做一款游戏，以链接分享，由社区评选。',
    // play / cards
    'Build your own game in minutes': '几分钟，做出你自己的游戏', 'Type an idea. Play it in minutes.': '写下一个点子，几分钟后就能玩。', 'What is Gamie': 'Gamie 是什么', 'Phone first': '手机优先', 'Or build it in your own agent with': '也可以在你自己的 Agent 里用', 'Explore': '发现', 'All categories': '全部分类', 'More games': '更多游戏', 'Updated every week': '每周更新', 'Play the best vibe-coded games': '玩最好的 <em>vibe</em> 游戏', 'Meet the creators': '认识创作者', 'All': '全部', '3D only': '只看 3D', 'Newest': '最新',
    'Found on': '发现于', 'Anywhere': '全部来源', 'Live': '实时', 'Playable': '可直接玩', 'Unknown creator': '未知作者', 'Is this yours? Claim or remove': '这是你的作品？认领或下架',
    'Listings are links to third-party pages that their creators made public. Titles and credits are shown as given at the source; each link was last checked on the date in our index. Creators can claim or remove a listing from its card at any time.':
      '收录内容都是作者公开发布的第三方页面链接。标题和署名按原始来源显示，每个链接都标注了最近检查日期。作者可以随时在卡片上认领或下架。',
    'Review queue': '审核队列',
    // make
    'For vibe coders': '给 vibe coder', 'Make vibe games that feel good': '做出<em>手感好</em>的 vibe 游戏',
    'A one-line prompt gets you a game that runs. Gamie helps with the rest: the timing, impact and polish that keep people playing, pulled straight into your own coding agent.':
      '一句提示词能做出一个能跑的游戏。剩下的交给 Gamie：节奏、打击感和打磨，这些让人愿意一直玩下去的东西，直接装进你自己的编程助手。',
    'Connect your agent': '接入你的编程助手', 'Claude Code, Cursor or Codex. One command. No account, no API key.': 'Claude Code、Cursor 或 Codex，一条命令搞定，不用注册，不用 API key。',
    'Other clients': '其他客户端', 'Add game feel': '加上手感', 'Browse game feel': '浏览手感组件', 'Start from a recipe': '从配方开始', 'Browse recipes': '浏览配方', 'Share it': '分享出去',
    'Made something good? Send it in. The best ones go into the weekly picks, credited to you.': '做出好东西了？发给我们。最好的会进入每周精选，并署上你的名字。',
    'Poke the live demo, then add it by name.': '先玩玩演示，再按名字加进游戏。', 'Open recipes': '开源配方', 'Whole games you can remake: prompt, mechanics, look, sound and source.': '可以整款重做的游戏：提示词、机制、画风、音效和源码。',
    'Live demo': '在线演示',
    // creators
    'The people making vibe games': '做 <em>vibe 游戏</em>的人',
    'Everyone behind a game we list, linked to their own pages. Is one of them you? Open your profile to claim it, fix the details or take it down.': '我们收录的每款游戏背后的作者，都链接到他们自己的主页。其中有你吗？打开你的主页，可以认领、修改信息或下架。',
    'Profiles are built from the public posts where creators shared their games. Nothing is copied or hosted here.': '主页信息来自创作者公开分享游戏的帖子，我们不复制、不托管任何内容。',
    'X profile ↗': 'X 主页 ↗', 'Reddit profile ↗': 'Reddit 主页 ↗', 'Is this you? Claim this profile': '是你吗？认领这个主页', 'Claim this profile.': '认领这个主页。',
    'Add your links and a short bio, fix a credit, list another game of yours, or ask us to take the profile down.': '添加你的链接和简介、修正署名、补充你的其他游戏，或者要求我们下架主页。',
    'I want to': '我想要', 'Claim my profile': '认领我的主页', 'Add another game of mine': '补充我的其他游戏', 'Fix a credit or detail': '修正署名或信息', 'Remove my profile and games': '下架我的主页和游戏',
    'A link that shows this is you': '能证明是你的链接', 'https:// (a post or page on the account above)': 'https://（上面这个账号发的帖子或页面）', 'Continue on GitHub': '去 GitHub 继续',
    'This opens a pre-filled issue on our GitHub repo. Removal requests are acted on as soon as we see them.': '会在我们的 GitHub 仓库打开一个预填好的 issue。下架请求我们看到后会立即处理。',
    'Is this yours?': '这是你的作品吗？', 'Claim the listing to edit its details, or ask us to take it down. Removal requests from the creator are honoured without questions.': '认领后可以修改信息，也可以要求下架。作者本人的下架请求，我们无条件执行。',
    'Claim this listing': '认领这条收录', 'Remove this listing': '下架这条收录', 'Fix the credit or details': '修正署名或信息', 'Your public handle or a link that shows it is yours': '你的公开账号，或能证明是你作品的链接',
    '@handle or https://': '@账号 或 https://', 'Discover': '发现', 'Submit a game.': '提交一款游戏。',
    'Yours or one you found. We check that it loads and that the creator shared it publicly, then list it with a link and credit.': '你自己的，或者你发现的都行。我们会确认能打开、作者是公开分享的，再以链接加署名的方式收录。',
    'Playable link': '可玩链接', 'Creator handle': '作者账号', 'Where it was shared': '在哪里分享的', 'Link to the post': '帖子链接', '@handle': '@账号',
    'This opens a pre-filled public issue on our GitHub repo (a free GitHub account is needed). We check every link by hand before listing it.': '会在我们的 GitHub 仓库打开一个预填好的公开 issue（需要一个免费 GitHub 账号）。每个链接收录前我们都会人工检查。',
    // game page
    'Play here': '在这里玩', 'Made with': '制作工具', 'Engine': '引擎', 'Shared': '分享时间', 'Link checked': '链接检查', 'Where it was shared ↗': '在哪里分享的 ↗', 'Copy share link': '复制分享链接', 'Profile': '主页',
    'Play here runs the creator’s own page in a sandboxed frame. Gamie links to the creator’s site and credits them; nothing is copied or hosted here.': '「在这里玩」会在一个隔离的框里运行作者自己的页面。Gamie 只链接作者的网站并署名，不复制、不托管任何内容。',
    'Gamie links to the creator’s site and credits them; nothing is copied or hosted here.': 'Gamie 只链接作者的网站并署名，不复制、不托管任何内容。',
    // mechanics + recipes + mcp
    'Mechanics': '手感组件', 'Small parts that make a game feel good.': '让游戏手感变好的小零件。', 'Each one is a live demo, a prompt and an install command. Poke them. They react.': '每个都有在线演示、提示词和安装命令。点点看，它们会有反应。',
    'Live demo. Click, tap or use the keyboard inside the frame.': '在线演示。在框里点击、触摸或用键盘操作。', 'Install': '安装', 'Key numbers': '关键数值', 'Or paste into your agent': '或者粘贴进你的编程助手',
    'Copy prompt': '复制提示词', 'Works with': '适用于', 'In the wild': '实际应用', 'Games using it.': '用到它的游戏。',
    'The first line works once {0} is installed; the prompt works in any coding agent as is.': '安装 {0} 之后第一行就能用；提示词在任何编程助手里都能直接用。',
    'Every game is a recipe': '每款游戏都是一份<em>配方</em>', 'Remix': '改编', 'Remake this game': '重做这款游戏', 'Lineage': '谱系', 'remixed into →': '改编成 →', 'Prompt': '提示词', 'Art direction': '美术方向',
    'Sound': '音效', 'Recipe': '配方', 'More recipes': '更多配方', 'Make it yours.': '做成你的版本。', 'Keep the mechanics and feel. Change what it looks like and who it is about.': '保留机制和手感，换掉外观和主角。',
    'New theme': '新主题', 'Player is': '玩家是', 'Difficulty': '难度', 'Chill': '轻松', 'Same as original': '和原作一样', 'Brutal': '硬核', 'With Gamie MCP': '使用 Gamie MCP', 'Without MCP': '不用 MCP',
    'Paste into Claude Code, Cursor or Codex. The MCP version also pulls the source and mechanic code: {0}.': '粘贴到 Claude Code、Cursor 或 Codex。MCP 版本还会拉取源码和组件代码：{0}。', 'install it': '去安装',
    'Run this in your terminal, then start claude in your project.': '在终端里运行这条命令，然后在你的项目里启动 claude。',
    'Add this to ~/.cursor/mcp.json (or .cursor/mcp.json in your project), then reload Cursor.': '把这段加到 ~/.cursor/mcp.json（或项目里的 .cursor/mcp.json），然后重新加载 Cursor。',
    'Run this once (it writes ~/.codex/config.toml for you).': '运行一次即可（会自动写入 ~/.codex/config.toml）。',
    'In the macOS menu bar: Claude → Settings… → Developer → Edit Config. Add this to claude_desktop_config.json, then quit and reopen Claude.': '在 macOS 菜单栏：Claude → 设置… → 开发者 → 编辑配置。把这段加到 claude_desktop_config.json，然后退出并重新打开 Claude。',
    'Any MCP client that runs stdio servers. Needs Node 18+.': '任何支持 stdio 服务器的 MCP 客户端都可以，需要 Node 18+。', 'Source on GitHub': 'GitHub 源码', 'Browse mechanics': '浏览手感组件',
    'Find recipes, mechanics and AI games from the web': '搜索配方、手感组件和网上的 AI 游戏', 'Prompt, mechanics, look, sound and source of a game': '一款游戏的提示词、机制、画风、音效和源码',
    'A game-feel part with a working reference implementation': '一个手感组件，附可运行的参考实现', 'Every recipe or mechanic, by genre or category': '全部配方或组件，按类型或分类',
    'Publish a game you made to your Gamie account': '把你做的游戏发布到你的 Gamie 账号', 'publish_game needs an access token from your account.': 'publish_game 需要你账号里的访问令牌。', 'Make an access token': '生成访问令牌',
    'Then just ask: “Add hit-stop to my game” · “Remake Neon Drift, but underwater” · “Find AI-made racing games for inspiration”.': '然后直接说：“给我的游戏加上打击停顿” · “把 Neon Drift 重做成水下版” · “找一些 AI 做的赛车游戏找灵感”。',
    'Popular': '热门', 'Gamie MCP': 'Gamie MCP',
    'Gamie Studio · early access': 'Gamie Studio · 抢先体验',
    'One sentence. A game-ready character.': '一句话，做出能直接用的游戏角色。',
    'Describe a character. Get it drawn, animated and given sound effects in one style, as files your game can load. Then publish the game on Gamie.': '描述一个角色，就能得到画风统一的立绘、动画和音效，是游戏能直接读取的文件。做完把游戏发布到 Gamie。',
    'Request early access': '申请抢先体验',
    'How making works': '了解怎么做游戏',
    'Examples': '示例',
    'Each one: the sentence, the sheet it made, and a small demo you can play.': '每个示例都有：那句话、生成的 sprite sheet，以及一个能玩的小 demo。',
    'Examples are being made': '示例正在制作中',
    'Real examples go here before this page is shared.': '公开这个页面之前，这里会放上真实生成的示例。',
    'Play the demo': '玩 demo',
    'What you get': '你会得到什么',
    'Drawn': '立绘',
    'A character in the style you describe, on a clean transparent background.': '按你描述的画风画出角色，透明背景。',
    'Animated': '动画',
    'Idle, run, jump and attack, cut into sprite sheets with frames that line up.': '待机、跑、跳、攻击，切成帧对齐的 sprite sheet。',
    'Voiced': '音效',
    'A matching set of sound effects: steps, jump, hit and a short victory sting.': '一套配套音效：脚步、跳跃、受击，还有一段胜利音效。',
    'Ready to load': '直接能用',
    'Files and a manifest that Phaser and three.js games can read as they are.': '附带清单文件，Phaser 和 three.js 游戏可以直接读取。',
    'Dropped into your project': '直接放进你的项目',
    'Your own agent pulls it in through the Gamie MCP, next to the game-feel parts.': '你自己的 agent 通过 Gamie MCP 把它放进项目，和手感组件放在一起。',
    'Price at launch': '上线后的价格',
    'Not on sale yet. Prepaid credits, no subscription.': '现在还不能买。预付 credits，不是订阅。',
    'Starter': '入门',
    'Creator': '创作者',
    '10 characters': '10 个角色',
    '40 characters': '40 个角色',
    'The first 100 people on the early-access list get 20 free characters at launch.': '抢先体验名单的前 100 位，上线时送 20 个免费角色。',
    'Email': '邮箱',
    'Which would you buy?': '你会买哪一档？',
    'Starter · $5': '入门 · $5',
    'Creator · $15': '创作者 · $15',
    'Just curious': '只是看看',
    'What are you making? (optional)': '你在做什么游戏？（选填）',
    'We only use your email to tell you when Studio opens. It is never shared, and you can ask us to delete it at any time.': '邮箱只用来通知你 Studio 上线，不会分享给任何人，你可以随时要求删除。',
    "You're on the list": '已加入名单',
    "We'll email you when Studio opens.": 'Studio 上线时我们会发邮件通知你。',
    'Early access is not open yet': '抢先体验还没开放',
    'Could not save. Please try again.': '没保存上，再试一次吧。',
    'Need the art and sound too? Studio early access →': '还需要美术和音效？申请 Studio 抢先体验 →',
    'Studio': '素材工坊',
    'Library': '游戏库',
    'Your library': '我的游戏库',
    'Games you played and saved, kept in this browser. No account needed.': '你玩过和收藏的游戏，保存在这个浏览器里，不需要账号。',
    'Recently played': '最近玩过',
    'Clear history': '清除记录',
    "Start with this week's picks": '从本周精选开始',
    'Continue playing': '继续玩',
    'Games you opened recently, kept in this browser.': '你最近打开过的游戏，保存在这个浏览器里。',
    'The home of vibe gaming': 'AI 游戏的主场',
    'Hand-picked web games made with AI. Free, no download, and every one credited to the person who made it.': '人工精选的 AI 网页游戏。免费、不用下载，每一款都署上作者的名字。',
    'Play now': '开始玩',
    'More made on Gamie': '更多在 Gamie 制作的游戏', 'Describe it in a sentence. The AI plans it with you and builds it.': '用一句话描述，AI 和你一起规划并做出来。', 'Remix of': '改编自',
    'Surprise me': '随便来一个', 'How it works': '怎么用',
    // home layout trial A/B (2026-12-02)
    'Pick a genre or type your own idea. The first playable version takes about 3 minutes.': '选个类型，或者直接写想法。大约 3 分钟就能玩到第一版。',
    'Planning is free. You see the price before anything is made.': '规划免费，开始做之前会先告诉你价格。',
    'Free asset makers, open templates and game feel.': '免费的素材工具、开源模板和手感组件。',
    'Each one started as a single sentence. Open it to play and read the prompt.': '每一款都从一句话开始。点开就能玩，还能看到那句提示词。',
    'My games': '我的游戏', 'Pick up where you left off': '接着做', 'Start from one sentence': '从一句话开始',
    'Make a game from one sentence': '一句话，做出一款游戏', 'AI Game Generator: make a game from one sentence': 'AI 游戏生成器：一句话做出一款游戏', 'Pick a genre or describe your own. The first playable version takes about 3 minutes.': '选个类型，或者直接写你的想法。大约 3 分钟就能玩到第一版。',
    'What game should we make?': '想做一款什么游戏？', 'Create game': '做游戏', 'Start from a genre': '从一个类型开始', 'Pick a genre': '选一个类型',
    'Each card fills in a written idea you can change before you start.': '每张卡会填入一句写好的想法，开始前你还能改。',
    'Make your own': '做你自己的游戏', 'One sentence is enough. About 3 minutes to the first version.': '一句话就够，大约 3 分钟出第一版。',
    'The AI asks you three questions and offers three looks, then builds a first version you can play. You see the price before anything is charged.': 'AI 先问你三个问题、给三种画风，再做出能玩的第一版。扣费前会先告诉你价格。',
    'Describe it': '描述它', 'One sentence is enough. Add a sketch or a screenshot if you have one.': '一句话就够。有草图或截图也可以附上。',
    'Plan it together': '一起规划', 'Answer three quick questions and pick a look. No code is written yet.': '回答三个小问题，选一种画风。这一步还不写代码。',
    'How does the beat change your jump?': '节拍怎么影响跳跃？', 'Jump lands on the beat': '跳跃落在节拍上', 'Recommended': '推荐', 'Hold to jump higher': '按住跳得更高',
    'Play and change it': '玩和修改', 'Every version is playable right away. Ask for changes in the chat.': '每一版都马上能玩，在对话里说要改什么。', 'make it harder': '难一点',
    'Publish it': '发布', 'Your game gets its own page and link, and shows up in Play.': '你的游戏会有自己的页面和链接，并出现在“游戏”里。',
    'New game': '新游戏', 'Play the best AI-made web games': '玩最好的 AI 网页游戏', 'Make it': '做出来',
    'Describe a game you want to play…': '描述一款你想玩的游戏……', 'Describe a game you want to play': '描述一款你想玩的游戏',
    'More picks this week': '本周更多精选', 'The rest of this week’s hand-picked games.': '本周人工精选的其他游戏。', 'Web game': '网页游戏',
    'Make one': '做一个',
    'All-time best': '历代最佳',
    'AI games worth playing this week': '这周值得玩的 AI 游戏', 'New picks every Monday. All free, open and play.': '每周一更新，全部免费，打开就玩。',
    'This week’s picks': '本周精选', 'This week’s pick': '本周精选', 'Up next': '接下来',
    'Details': '详情',
    'Open source': '开源',
    'Remix this game': 'Remix 这款游戏',
    'The creator published the source. Start from it in your own agent, keep their credit, and check the license in the repo.': '作者公开了源码。可以在你自己的 agent 里以它为起点改，保留原作者署名，并遵守仓库里的许可协议。',
    'View the source ↗': '查看源码 ↗',
    'Start from one sentence': '从一句话开始',
    'What do you want to make?': '你想做什么游戏？',
    "Describe your game. We write the prompt and pick the game-feel parts, and your own agent builds it, so there's nothing to pay us.": '描述你的游戏。我们来写提示词、挑好手感组件，由你自己的 agent 来做，所以不用付我们任何费用。',
    'Write my prompt': '帮我写提示词',
    'Connect the Gamie MCP first': '先接入 Gamie MCP',
    "No GitHub account? If we told you about this listing, just reply to that message and we'll take care of it.": '没有 GitHub 账号？如果我们联系过你，直接回复那条消息就行，我们来处理。',
    'Quality standards': '收录标准', 'Brand': '品牌',
    'What makes the cut': '怎样才能被收录',
    'Gamie is picky on purpose. Every game here passes the same bar, and every weekly pick is chosen by a person.': 'Gamie 是故意挑剔的。这里的每款游戏都过了同一条门槛，每周精选都由真人挑选。',
    'Made mostly with AI': '主要由 AI 制作',
    'The creator says in public that AI wrote most of the code, and we link to where they said it.': '作者公开说明大部分代码由 AI 写成，我们会链接到他们说这句话的地方。',
    'Free to play in a browser': '浏览器里免费直接玩',
    'No download, no sign-in and no payment to start playing.': '不用下载、不用登录、不用付费，打开就能玩。',
    'An original game': '原创作品',
    "No clones of other people's games, characters or names. Inspired by is fine; copies are not.": '不收别人游戏、角色或名字的克隆。受启发可以，照抄不行。',
    'A real game': '真正的游戏',
    'Something you can play and win, lose or score in, not a tech demo, a tool or a screensaver.': '能玩、有输赢或分数，而不是技术演示、工具或屏保。',
    'Not a content farm': '不收批量农场',
    "We list a creator's best work, not hundreds of near-identical games.": '我们收录作者最好的作品，而不是几百款大同小异的游戏。',
    'Credited and respected': '署名并尊重作者',
    "We link to the creator's own page and show the image they publish. Nothing is copied or hosted here, and creators can claim or remove a listing at any time.": '我们链接作者自己的页面，展示作者公开发布的图片。不复制、不托管任何内容，作者可以随时认领或下架。',
    'How weekly picks are chosen': '每周精选怎么选',
    'Each week a person picks five games that stand out for how they look, how they feel to play, or what they try. Every pick says why.': '每周由真人挑出 5 款在画面、手感或创意上出彩的游戏，每一款都会写明为什么。',
    'Read the picks': '看社区精选',
    'Share kit': '分享工具包',
    "Made this game? Show it's on Gamie. Badges link back here.": '这是你做的游戏？放上徽章，让大家知道它在 Gamie 上，点击会回到这里。',
    'Our standards': '收录标准',
    'Dark': '深色',
    'Light': '浅色',
    'Weekly pick': '每周精选',
    'Weekly pick, dark': '每周精选 · 深色',
    'Copy post': '复制推文',
    'Save': '收藏', 'Saved': '已收藏', 'Removed from saved': '已取消收藏', 'Removed from Library': '已从游戏库移除', 'History cleared': '已清除记录',     'Nothing saved yet': '还没有收藏', 'Tap ♡ on any game to save it here.': '点任意游戏上的 ♡，就能收藏到这里。', 'Three at random': '随机三款', 'Shuffle ↻': '换一批 ↻',
    'Not sure what to play? Let the arcade pick.': '不知道玩什么？让我们帮你挑。', 'Touch-friendly': '手机可玩', 'Touch': '触屏', 'Guides': '游戏指南', 'Learn': '学做游戏', 'Learn to make games': '学做游戏：教程和拆解', 'All guides': '全部指南',
    'Where to start': '从这里开始玩', 'Short lists of the vibe-coded games worth your time, picked by theme and kept up to date as new games arrive.': '按主题挑出值得一玩的 vibe 游戏，有新游戏时会自动更新。', 'Copy': '复制', 'Games': '游戏', 'Gamie original': 'Gamie 原创', 'Gamie remix': 'Gamie 改编',
    'Where it came from, where it went.': '它从哪来，又改编成了什么。', 'Open recipes to start from': '可以直接拿来改的开源配方', 'Ask your agent to remake one with get_recipe.': '让你的 agent 用 get_recipe 重做其中一款。', 'All recipes': '全部配方', 'Game feel to add by name': '报名字就能加的手感组件', 'Ask your agent to add one with get_mechanic.': '让你的 agent 用 get_mechanic 加上其中一个。', 'All mechanics': '全部手感组件',
    // jam / publish / 404
    'Pick any game on the wall, remake it in your agent, publish it as a link. Dates, rules and prizes will be announced here first.': '挑一款游戏，用你的编程助手重做，以链接发布。日期、规则和奖品会首先在这里公布。',
    'Start from one of these': '从这些开始', 'Publish': '发布', 'One file in. One link out.': '放进一个文件，拿到一个链接。',
    'Drop the HTML file your agent made. You get a game page, a share link and a spot on the charts.': '把你的编程助手做出的 HTML 文件拖进来，就能得到一个游戏页和一个分享链接。',
    '.html · up to 5 MB': '.html · 最大 5 MB', 'Drop your game here': '把游戏拖到这里', 'Publishing opens soon. For now this preview runs only in your browser tab; nothing is uploaded.': '发布功能即将开放。目前预览只在你的浏览器里运行，不会上传任何东西。',
    'or': '或', 'Choose file': '选择文件', 'Try with a sample': '用示例试试', 'Preview': '预览', 'Your game': '你的游戏',
    'When publishing opens, this link will work anywhere, embed in any site, and credit the game you remixed from.': '发布开放后，这个链接在哪里都能用，可以嵌入任何网站，并署名你改编的原作。',
    'Game over.': '游戏结束。', 'Respawn at home': '回到首页重生', 'Play all games': '玩全部游戏',
    // weekly
    'Copy link': '复制链接', 'Copy post for X': '复制 X 推文', 'Details': '详情', 'All issues': '全部期数', 'Every Monday': '每周一',
    'This week in vibe gaming ': '本周精选', 'This week in vibe gaming.': '本周精选',
    // search
    // navigation kit (2026-12-02)
    'Search games and creators': '搜索游戏和创作者',
    'Cancel': '取消',
    'Go to': '前往', 'More': '更多', 'MCP for coding agents': '给编程 agent 用的 MCP',
    'From the web': '网上的游戏', 'Fresh from the web': '最新游戏', 'Gamie recipes': 'Gamie 配方', 'Pages': '页面', 'Open': '打开', 'Go': '前往',
    'Make: start here': '制作：从这里开始', 'Game feel (mechanics)': '手感组件', 'Connect Gamie MCP': '接入 Gamie MCP', 'Gamie Jam': 'Gamie Jam',
  };

  // patterns (text nodes, attributes and whole elements)
  const R = [
    [/^by (.+)$/, (_, a) => `作者 ${a}`],
    [/^(\d+) small parts that make a game feel good, each with a live demo and its key numbers\.$/, (_, n) => `${n} 个让游戏手感变好的小组件，每个都有在线演示和关键参数。`],
    [/^(\d+) open games you can play right now, each a single HTML file with its prompt, mechanics and art direction\. Pick one and remake it your way\.$/, (_, n) => `${n} 款现在就能玩的开放游戏，每款都是一个 HTML 文件，附带提示词、机制和美术方向。挑一个，按你的想法重做。`],
    [/^Issue #(\d+) · Week of (\w{3}) (\d+) · picked by hand from (\d+) games$/, (_, n, m, d, c) => `第 ${n} 期 · ${week(m, d)} · 从 ${c} 款游戏中人工精选`],
    [/^Week of (\w{3}) (\d+), (\d{4})$/, (_, m, d, y) => week(m, d, y)],
    [/^This week in vibe gaming · Issue #(\d+)$/, (_, n) => `本周精选 · 第 ${n} 期`],
    [/^Issue #(\d+)$/, (_, n) => `第 ${n} 期`],
    [/^Issue #(\d+) · Week of (\w{3}) (\d+)$/, (_, n, m, d) => `第 ${n} 期 · ${week(m, d)}`],
    [/^Pick #(\d+)$/, (_, n) => `精选 #${n}`], [/^This week in vibe gaming · Pick #(\d+)$/, (_, n) => `本周精选 · #${n}`],
    [/^(\d+) played$/, (_, n) => `玩过 ${n} 款`], [/^(\d+) saved$/, (_, n) => `收藏 ${n} 款`], [/^Saved \((\d+)\)$/, (_, n) => `收藏（${n}）`], [/^Guide · (\d+) games$/, (_, n) => `指南 · ${n} 款游戏`], [/^← Issue #(\d+)$/, (_, n) => `← 第 ${n} 期`], [/^Issue #(\d+) →$/, (_, n) => `第 ${n} 期 →`],
    [/^(\d+) · Pick of the week$/, (_, n) => `${n} · 本周最佳`],
    [/^Five AI-made web games we think are worth your time, picked by hand each week and credited to the people who made them\. (\d+) issues? so far\.$/, (_, n) => `每周人工挑选 5 款值得一玩的 AI 网页游戏，并署上作者的名字。目前共 ${n} 期。`],
    [/^(\d+) vibe-coded games$/, (_, n) => `${n} 款 vibe 游戏`], [/^(\d+) creators$/, (_, n) => `${n} 位创作者`], [/^New: (.+)$/, (_, t) => `新：${t}`],
    [/^(\d+) game-feel parts for your agent$/, (_, n) => `${n} 个手感组件`],
    [/^(\d+) vibe-coded games, sorted the way you like to play\.$/, (_, n) => `${n} 款 vibe 游戏，按你喜欢的玩法分好类。`],
    [/^All (\d+) games$/, (_, n) => `全部 ${n} 款游戏`], [/^All (\d+)$/, (_, n) => `全部 ${n}`], [/^(\d+) games?$/, (_, n) => `${n} 款游戏`], [/^(\d+) parts$/, (_, n) => `${n} 个组件`],
    [/^(\d+) people$/, (_, n) => `${n} 人`], [/^(\d+) creators so far$/, (_, n) => `目前 ${n} 位创作者`], [/^(\d+) games? · (.+)$/, (_, n, t) => `${n} 款 · ${t}`],
    [/^(\d+) games people made with AI and shared in public, from X, game jams, itch and Hacker News\. Every card opens the creator's own page and credits the post where we found it\. Nothing is copied or rehosted\.$/,
      (_, n) => `${n} 款大家用 AI 做出来、公开分享的游戏，来自 X、Game Jam、itch.io 和 Hacker News。每张卡片都打开作者自己的页面，并注明我们在哪里发现它。不复制、不转存任何内容。`],
    [/^(\d+) of (\d+) games$/, (_, a, b) => `${a} / ${b} 款游戏`], [/^· (\d+) preview on hover$/, (_, n) => `· ${n} 款悬停可预览`],
    [/^Source · (.+) ↗$/, (_, p) => `来源 · ${P[p] || p} ↗`],
    [/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})$/, (_, m, y) => `${y}年${MON[m]}月`],
    [new RegExp(`^${GENRE_RX}( · .+)?$`), (_, a, rest = '') => g(a) + rest.replace(new RegExp(`(?<= · )${GENRE_RX}(?= · |$)`, 'g'), m => g(m))],
    [/^(Movement|Feel|Progression|Feedback|Camera|Combat|UI|Audio|Generation)$/, (_, a) => g(a)],
    [/^Gamie (original|remix) · (.+)$/, (_, k, a) => `Gamie ${k === 'original' ? '原创' : '改编'} · ${g(a)}`], [/^Gamie · (.+)$/, (_, a) => `Gamie · ${g(a)}`],
    [new RegExp(`^(.+?) · ${GENRE_RX}( · .+)?$`), (_, a, b, rest = '') => `${a} · ${g(b)}${rest.replace(new RegExp(`(?<= · )${GENRE_RX}(?= · |$)`, 'g'), m => g(m))}`],
    [/^(Game jam|Web)$/, (_, p) => P[p]],
    [/^Play on (.+) ↗$/, (_, h) => `在 ${h} 上玩 ↗`], [/^More from (.+)$/, (_, c) => `更多来自 ${c} 的作品`],
    [/^More (\w+) games$/, (_, a) => `更多${g(a[0].toUpperCase() + a.slice(1))}游戏`], [/^All (\w+)$/, (_, a) => `全部${g(a[0].toUpperCase() + a.slice(1))}`],
    [/^(\d+) games? on Gamie · found on (.+?)(?: · made with (.+))?$/, (_, n, f, m) => `Gamie 上有 ${n} 款 · 发现于 ${f.split(', ').map(x => P[x] || x).join('、')}${m ? ` · 使用 ${m}` : ''}`],
    [/^This opens a pre-filled issue on our GitHub repo\. Removal requests from the creator are acted on as soon as we see them\. Listed link: (.+)$/, (_, h) => `会在我们的 GitHub 仓库打开一个预填好的 issue。作者本人的下架请求，我们看到后会立即处理。收录的链接：${h}`],
    [/^(\d+) parts, each with a live demo and its key numbers\. Ask: “add hit-stop to my game”\.$/, (_, n) => `${n} 个组件，每个都有在线演示和关键数值。直接说：“给我的游戏加上打击停顿”。`],
    [/^(\d+) open games with prompt, mechanics and source\. Ask: “remake Neon Drift, but underwater”\.$/, (_, n) => `${n} 款开源游戏，附提示词、机制和源码。直接说：“把 Neon Drift 重做成水下版”。`],
    [/^(\d+) components · each one is a live demo$/, (_, n) => `${n} 个组件 · 每个都能在线玩`],
    [/^(\d+) games you can play right now, each a single HTML file with its prompt, mechanics and art direction open\. Pick one and remake it in your agent\.$/, (_, n) => `${n} 款现在就能玩的游戏，每款都是单个 HTML 文件，提示词、机制和美术方向全部公开。挑一款，用你的编程助手重做。`],
    [/^Every remake credits its source\. (.+) has (\d+) remakes? on Gamie so far\.$/, (_, t, n) => `每个重做版本都会注明原作。${t} 在 Gamie 上已有 ${n} 个重做版本。`],
    [/^Delete (.+)$/, (_, n) => `删除 ${n}`], [/^(\d+) versions · (.+)$/, (_, n, d) => `${n} 个版本 · ${d}`],
    [/^Sprite (\d+)$/, (_, n) => `精灵 ${n}`],
    [/^Added to pack: (.+)$/, (_, n) => `已加入素材包：${n}`], [/^Remove (.+)$/, (_, n) => `移除 ${n}`],
    [/^(.+) by Gamie$/, (_, t) => `${t}（Gamie）`],
    [/^Remake · (.+)$/, (_, t) => `重做 · ${t}`], [/^Remake (?!web games)(.+)$/, (_, t) => `重做 ${t}`], [/^Remix: (.+)$/, (_, t) => `改编：${t}`], [/^Recipe (.+) · (\d+) files?$/, (_, e, n) => `配方 · ${e} · ${n} 个文件`], [/^(.+) · (\d+) file$/, (_, e, n) => `${e} · ${n} 个文件`],
    [/^Remake web games in (.+) with Gamie$/, (_, c) => `用 Gamie 在 ${c} 里<em>重做网页游戏</em>`], [/^One-click mechanics for (.+)$/, (_, c) => `一键安装手感组件（${c}）`],
    [/^This page doesn't exist, but this one does\. Jump around while you're here: it's (.+), one of our (\d+) game-feel parts\.$/, (_, m, n) => `这个页面不存在，但这个游戏是真的。来都来了，跳几下吧：这是 ${m}，我们 ${n} 个手感组件之一。`],
    [/^No games match “(.*)”\. Try a genre like racing or puzzle\.$/, (_, q) => `没有和“${q}”匹配的游戏。试试“racing”或“puzzle”这样的类型。`],
    [/^(.+): use the arrow keys to scroll$/, (_, t) => `${tr(t)}：用方向键滚动`], [/^(.+): details and play$/, (_, t) => `${t}：详情和游玩`],
    [/^Play (.+) on (.+) \(opens in a new tab\)$/, (_, t, h) => `在 ${h} 上玩 ${t}（新标签页打开）`],
    [/^(.+) is unavailable right now\. Pick another model\.$/, (_, t) => `${t} 现在用不了，换一个模型吧。`], [/^(.+) isn't offered in your region\. Pick another model\.$/, (_, t) => `你所在的地区用不了 ${t}，换一个模型吧。`],
    [/^(.+) — Gamie$/, (_, t) => `${tr(t)} — Gamie`], [/^Gamie — the home of vibe gaming$/, () => 'Gamie — AI 游戏的主场'],
    [/^Week of (\w{3}) (\d+), (\d{4}) — Gamie$/, (_, m, d, y) => `${week(m, d, y)} — Gamie`],
  ];

  function tr(s) {
    if (lang !== 'zh' || !s) return s;
    const k = s.replace(/\s+/g, ' ').trim();
    if (D[k] !== undefined) return D[k].replace(/<\/?em>/g, '');
    for (const [rx, fn] of R) { const m = k.match(rx); if (m) return fn(...m).replace(/<\/?em>/g, ''); }
    return s;
  }
  function trHTML(k) {
    if (D[k] !== undefined) return D[k];
    for (const [rx, fn] of R) { const m = k.match(rx); if (m) return fn(...m); }
    return null;
  }

  // content we never translate: game titles, notes, creators, prompts, code
  const SKIP = '.ptitle,.dnote,.dmeta h3,.gmeta h3,.pick-meta h3,.pick-meta p,.crmeta b,.stk-c,.wkp-text h2,.wkp-text p,.gd-info h1,.gd-note,.prompt,.keys,.agent-log,.cmd code,.mcp-code pre,.reel-cap,.cl-item,'
    + '.chead2 h1,.pick-by,.gd-by,.wkp-by,.fbig-word,.cava,.mcard h3,.card h3,.brand,.cmdk-item b,.wkx-meta p,.wkp-head p,code,pre,iframe,script,style,svg,[data-noi18n]';
  const keyOf = el => { let s = ''; el.childNodes.forEach(n => { s += n.nodeType === 3 ? n.textContent : n.nodeType === 1 ? (n.tagName === 'BR' ? ' ' : keyOf(n)) : ''; }); return s; };

  function apply(root) {
    if (lang !== 'zh' || !root) return;
    root.querySelectorAll?.('option:not([value])').forEach(o => o.setAttribute('value', o.textContent));
    // 1. whole elements with links or emphasis inside (e.g. headings with <em>, notes with a link)
    root.querySelectorAll?.('h1,h2,h3,p,.lead,.note,.tag,label,dd,li,a,button,span,div.empty').forEach(el => {
      if (el.dataset.i18n || !el.children.length || el.closest(SKIP)) return;
      if (el.children.length === 1 && el.children[0].textContent.trim() === el.textContent.trim()) return;  // a plain wrapper: let the inner element (e.g. a chip with an icon) be translated on its own
      if (![...el.children].some(c => c.tagName === 'EM' || c.tagName === 'BR' || c.textContent.trim())) return;  // only icons inside: the text pass handles it
      if ([...el.children].some(c => !/^(EM|A|BR|B|SPAN|STRONG)$/.test(c.tagName) || c.children.length > 1)) return;
      const k = keyOf(el).replace(/\s+/g, ' ').trim(); if (!k || k.length > 400) return;
      const kids = [...el.children].filter(c => c.tagName !== 'BR' && c.tagName !== 'EM');
      const tpl = k.replace(new RegExp(kids.map(c => c.textContent.trim()).filter(Boolean).map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') || '(?!)', 'g'), m => `{${kids.findIndex(c => c.textContent.trim() === m)}}`);
      let out = trHTML(k) ?? (tpl !== k ? trHTML(tpl) : null);
      if (out == null) return;
      if (/\{\d\}/.test(out)) out = out.replace(/\{(\d)\}/g, (_, i) => kids[+i] ? kids[+i].outerHTML : '');
      el.innerHTML = out; el.dataset.i18n = '1';
    });
    // 2. text nodes
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = []; let n; while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(t => {
      const el = t.parentElement; if (!el || el.closest(SKIP)) return;
      const raw = t.textContent; const k = raw.replace(/\s+/g, ' ').trim(); if (!k || !/[A-Za-z]/.test(k)) return;
      const out = tr(k); if (out !== k) t.textContent = raw.replace(raw.trim(), out);
    });
    // 3. attributes; option values keep their English so forms send the same text
    root.querySelectorAll?.('[aria-label],[placeholder],[title]').forEach(el => {
      if (el.closest(SKIP) && !el.matches('[aria-label]')) return;
      ['aria-label', 'placeholder', 'title'].forEach(a => { const v = el.getAttribute(a); if (v) { const o = tr(v); if (o !== v) el.setAttribute(a, o); } });
    });
  }

  window.PB_I18N = { lang, rootLang, landing: !!landing, tr, apply, zh: lang === 'zh' };
})();
