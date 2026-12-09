// Gamie's terms and privacy policy, in English and Chinese. One copy, used by the app (#/terms, #/privacy; app.js loads
// this file on demand) and by tools/build_share.py for the static pages s/terms/ and s/privacy/. Keep it plain JSON after
// the "window.PB_LEGAL = " prefix: the build script parses it.
// Blocks: ["p", en, zh] paragraph, ["li", en, zh] list item (neighbours join into one list).
// Inline: [text](url) link; {contact} how to reach us (CONTACT_EMAIL in app.js, else the report button);
// {{text}} a placeholder the owner still has to fill in (shown highlighted).
window.PB_LEGAL = {
"updated": "2026-12-09",
"terms": {
  "title": ["Terms of Service", "服务条款"],
  "lead": ["The rules for using Gamie: playing games, making them in the studio, publishing them and buying credits. Content rules and refunds are part of these terms.", "使用 Gamie 的规则：玩游戏、在工作室里做游戏、发布游戏、购买 credits。内容规范和退款说明也是条款的一部分。"],
  "sections": [
    {"id": "about", "h": ["1. Who we are", "1. 我们是谁"], "body": [
      ["p", "Gamie is a website where you can play AI-made web games and make your own with an AI game studio. Gamie is run by {{operator's legal name and address, to be added before payments open}} (\"we\", \"us\").", "Gamie 是一个网站：可以玩 AI 做的网页游戏，也可以用 AI 游戏工作室做自己的游戏。Gamie 的运营方是 {{运营方的法定名称和地址，开通付款前补上}}（下称“我们”）。"],
      ["p", "By using Gamie you agree to these terms and to our [Privacy Policy](#/privacy). If you don't agree, please don't use Gamie. The parts about accounts, credits and publishing apply when you use the studio.", "使用 Gamie 即表示你同意本条款和我们的[隐私政策](#/privacy)。如果不同意，请不要使用 Gamie。关于账号、credits 和发布的部分，在你使用工作室时适用。"]
    ]},
    {"id": "age", "h": ["2. Who can use Gamie", "2. 谁可以使用"], "body": [
      ["p", "You must be at least 13 years old to create an account. If you are under the age of adulthood where you live, a parent or guardian must agree to these terms for you and must approve any purchase.", "注册账号需要年满 13 岁。如果你在所在地还未成年，需要家长或监护人代你同意本条款，并且任何购买都要经过他们同意。"]
    ]},
    {"id": "account", "h": ["3. Your account", "3. 你的账号"], "body": [
      ["li", "You sign in with a one-time code sent to your email. Keep that inbox secure: anyone who can read it can sign in as you.", "登录方式是发到你邮箱的一次性验证码。请保管好邮箱：能看到你邮件的人就能登录你的账号。"],
      ["li", "One account per person. Don't create extra accounts to collect free trial credits, and don't use temporary email addresses.", "每人一个账号。不要为了领免费试用 credits 注册多个账号，也不要用临时邮箱。"],
      ["li", "Your display name is public (it shows on games you publish and on leaderboards). Don't impersonate anyone.", "你的显示名是公开的（会显示在你发布的游戏和排行榜上）。不要冒充他人。"],
      ["li", "Access tokens for coding agents act as you. Keep them secret and revoke any you no longer use.", "给编程 agent 的访问令牌等同于你本人。请妥善保管，不用的及时撤销。"],
      ["li", "We may suspend or close accounts that break these terms.", "违反本条款的账号，我们可能暂停或关闭。"]
    ]},
    {"id": "listed", "h": ["4. Games from other sites", "4. 来自其他网站的游戏"], "body": [
      ["p", "Games listed in Play and Discover belong to their creators. We link to the creator's own page and show the cover image they publish; we don't copy or host those games. When you play one, it runs from the creator's site and their terms and privacy policy apply. Creators can claim or remove a listing at any time.", "Play 和发现页里收录的游戏属于它们的作者。我们只链接到作者自己的页面并显示作者公开的封面图，不复制、不托管这些游戏。你玩这些游戏时，游戏来自作者的网站，适用作者的条款和隐私政策。作者可以随时认领或下架收录。"]
    ]},
    {"id": "yours", "h": ["5. What you make", "5. 你做的游戏"], "body": [
      ["p", "As between you and us, you own the games you make on Gamie, including your prompts and the assets you upload. We don't claim ownership of them.", "在你和我们之间，你在 Gamie 上做的游戏归你所有，包括你的提示词和你上传的素材。我们不主张这些内容的所有权。"],
      ["p", "So that we can run the service, you give us permission to store, process and copy your projects, and to send them to our AI model provider to carry out your requests. When you publish a game, you also give us a worldwide, non-exclusive, royalty-free licence to host it, show it, let anyone play it, make a cover image and a short gameplay clip from it, and feature it on Gamie and in posts that promote Gamie.", "为了提供服务，你授权我们存储、处理和复制你的项目，并把它发给我们的 AI 模型服务商来完成你的请求。你发布游戏时，还授予我们一项全球范围、非独占、免版税的许可：托管和展示这款游戏、让任何人玩、从游戏里截取封面图和一小段游玩片段，并在 Gamie 上以及宣传 Gamie 的内容里展示它。"],
      ["p", "Published games can be remixed: other people can start their own project from your game on Gamie, and the remix shows a link back to yours. You can unpublish your game at any time; that stops new plays and remixes, but remixes people already made stay theirs.", "已发布的游戏可以被改编（Remix）：别人可以在 Gamie 上以你的游戏为起点做自己的项目，改编作品会链接回你的游戏。你可以随时取消发布；取消后不会再有新的游玩和改编，但别人已经做好的改编仍归他们。"],
      ["p", "Games are made with AI. The result can have mistakes or bugs, and it can look like other works. Check what you publish: you are responsible for your published games and for having the rights to everything you put into them.", "游戏由 AI 生成，可能有错误或 bug，也可能与其他作品相似。请在发布前检查：你要对自己发布的游戏负责，并确保你放进游戏的所有内容你都有权使用。"]
    ]},
    {"id": "rules", "h": ["6. Content rules", "6. 内容规范"], "body": [
      ["p", "These rules apply to everything you make, upload or publish on Gamie, including prompts, reference images, assets, game titles and descriptions. Don't make or publish:", "以下规范适用于你在 Gamie 上做、上传或发布的所有内容，包括提示词、参考图、素材、游戏标题和简介。不要制作或发布："],
      ["li", "Anything that infringes someone else's rights, including fan games that use other people's characters, names, logos, music or art without permission, and copies of existing games.", "侵犯他人权利的内容，包括未经许可使用别人的角色、名字、logo、音乐或美术的同人游戏，以及照搬现有游戏的作品。"],
      ["li", "Sexual or pornographic content, and anything that sexualises minors.", "色情或性内容，以及任何涉及未成年人的性化内容。"],
      ["li", "Hate, harassment or threats against people or groups, and content that promotes violent extremism, self-harm or terrorism.", "针对个人或群体的仇恨、骚扰或威胁，以及宣扬暴力极端主义、自残或恐怖主义的内容。"],
      ["li", "Content about real people that is defamatory or invades their privacy.", "诽谤真实人物或侵犯其隐私的内容。"],
      ["li", "Games that harm players or the site: malware, phishing, crypto mining, collecting passwords or personal data, tracking players, or trying to break out of the game sandbox.", "伤害玩家或网站的游戏：恶意代码、钓鱼、挖矿、收集密码或个人信息、追踪玩家、试图突破游戏沙盒。"],
      ["li", "Real-money gambling, scams, spam, or anything illegal where you or your players are.", "真钱赌博、诈骗、垃圾内容，或在你或玩家所在地违法的任何内容。"],
      ["p", "Every published game has a Report button. Moderators review reports and can hide a game, and block an account from publishing (which also hides its games). Rights holders can file a copyright or trademark claim from the Report button or the [takedown page](#/takedown). If your game was taken down and you think we got it wrong, appeal from the game's page. How this works: [Copyright and takedowns](#/takedown).", "每款已发布的游戏都有举报按钮。审核员会处理举报，可以下架游戏，也可以禁止账号发布（同时下架它的所有游戏）。权利人可以通过举报按钮或[下架页](#/takedown)提交版权或商标投诉。如果你的游戏被下架、你认为我们处理错了，可以在游戏页上申诉。具体做法见[版权与下架](#/takedown)。"]
    ]},
    {"id": "credits", "h": ["7. Credits, payments and refunds", "7. Credits、付款和退款"], "body": [
      ["li", "Credits are prepaid units you spend on AI generations in the studio. Every action shows its expected cost before you spend anything, and you pay what the generation really used, which is usually a bit less.", "credits 是预付的点数，用来在工作室里支付 AI 生成。每一步花费前都会先显示预计价格，实际按这次生成真正的用量扣费，通常会少一点。"],
      ["li", "Credits have no cash value. They can't be exchanged for money, sold or moved to another account. Purchased credits don't expire while Gamie operates.", "credits 没有现金价值，不能兑换成钱、不能转卖，也不能转到别的账号。购买的 credits 在 Gamie 运营期间不会过期。"],
      ["li", "Free trial credits are a gift for trying Gamie: one trial per person. We may not grant them (for example to temporary email addresses, or to many new accounts from one network on the same day) and may remove trial credits obtained by breaking these terms.", "免费试用 credits 是送给新用户试用的，每人一次。某些情况下我们可能不发放（例如临时邮箱，或同一网络当天注册了很多新账号），通过违反条款得到的试用 credits 可能被收回。"],
      ["li", "A generation that fails is refunded automatically, and so is one you stop. A few fixes for errors the game reports are free each day.", "生成失败会自动退还 credits，你主动停止的生成也会全额退还。修复游戏报错每天有几次免费。"],
      ["li", "To keep costs under control, free trial generations and free fixes can pause for the rest of the day when Gamie's total daily usage reaches its limit. Accounts that bought credits have a higher limit.", "为了控制成本，当 Gamie 全站当天的用量达到上限时，免费试用生成和免费修复会暂停到第二天。买过 credits 的账号上限更高。"],
      ["li", "Payments are processed by Stripe. We never see or store your card number.", "付款由 Stripe 处理。我们看不到、也不保存你的卡号。"],
      ["li", "Refunds: if a payment went through but your credits didn't arrive, or you were charged for something that didn't work, contact us via {contact} and we'll put it right. Unused purchased credits can be refunded on request within {{14 days, to be confirmed}} of purchase. Credits already spent can't be refunded, except where the law says otherwise.", "退款：如果付款成功但 credits 没到账，或者你为没有正常完成的生成付了钱，请通过 {contact} 联系我们，我们会处理。购买后 {{14 天，待确认}} 内未使用的 credits 可以申请退款。已经用掉的 credits 不能退款，法律另有规定的除外。"]
    ]},
    {"id": "use", "h": ["8. Fair use of the service", "8. 合理使用"], "body": [
      ["p", "Don't try to get around limits or prices, sign up automatically, overload or attack the service, scrape it at scale, or use Gamie to break the law. We may rate-limit, pause or block use that harms the service or other people.", "不要试图绕过限制或价格、自动注册、让服务过载或攻击服务、大规模抓取内容，或用 Gamie 做违法的事。对伤害服务或他人的使用，我们可能限速、暂停或封禁。"]
    ]},
    {"id": "service", "h": ["9. The service, changes and liability", "9. 服务、变更和责任"], "body": [
      ["p", "Gamie is provided as it is and as available. We work to keep it running and your work safe, but we can't promise it will always be available, error-free, or that AI output will be what you wanted. Keep a copy of games that matter to you (the studio can download any game as an HTML file).", "Gamie 按现状和可用状态提供。我们会尽力保持服务运行、保护你的作品，但不能保证它永远可用、没有错误，也不能保证 AI 生成的结果符合你的预期。重要的游戏请自己留一份（工作室可以把任何游戏下载成 HTML 文件）。"],
      ["p", "We may change or stop features. If we close the studio, we will give notice on the site first.", "我们可能修改或停止某些功能。如果关闭工作室，会先在网站上通知。"],
      ["p", "To the extent the law allows, we are not liable for indirect or consequential losses, and our total liability to you is limited to what you paid us in the 12 months before the claim. Nothing in these terms limits rights you have under consumer law that can't be limited.", "在法律允许的范围内，我们不对间接或后果性损失负责，我们对你的全部责任以你在索赔前 12 个月内付给我们的金额为限。本条款不限制你依照消费者保护法享有的、不能被限制的权利。"],
      ["p", "These terms are governed by the laws of {{country or state, to be added}}.", "本条款适用 {{国家或地区，待补充}} 的法律。"]
    ]},
    {"id": "changes", "h": ["10. Changes to these terms", "10. 条款的修改"], "body": [
      ["p", "We may update these terms. The date at the top shows the latest version. For important changes we will tell you on the site before they apply. If you keep using Gamie after a change, you accept the new terms.", "我们可能更新本条款，页面顶部的日期就是最新版本。重要的修改会在生效前在网站上告诉你。修改后继续使用 Gamie，即表示你接受新的条款。"]
    ]},
    {"id": "contact", "h": ["11. Contact", "11. 联系我们"], "body": [
      ["p", "Questions about these terms: {contact}.", "对本条款有疑问：{contact}。"]
    ]}
  ]
},
"privacy": {
  "title": ["Privacy Policy", "隐私政策"],
  "lead": ["What Gamie collects, why, who helps us run the service, and the choices you have. We keep it small: no ads, no selling your data, no tracking cookies.", "Gamie 收集什么、为什么、有哪些服务商帮我们运行网站，以及你有哪些选择。我们尽量少收：没有广告，不卖你的数据，不用追踪 cookie。"],
  "sections": [
    {"id": "who", "h": ["1. Who is responsible", "1. 谁负责"], "body": [
      ["p", "Gamie is run by {{operator's legal name and address, to be added before payments open}}. For anything about your data, contact us via {contact}.", "Gamie 的运营方是 {{运营方的法定名称和地址，开通付款前补上}}。关于你的数据的任何问题，请通过 {contact} 联系我们。"]
    ]},
    {"id": "browse", "h": ["2. When you browse and play", "2. 浏览和玩游戏时"], "body": [
      ["li", "Visitor statistics: we use Cloudflare Web Analytics, which counts page views, referring sites, countries and browser types without cookies and without following you across sites.", "访问统计：我们使用 Cloudflare Web Analytics，统计页面浏览量、来源网站、国家和浏览器类型，不使用 cookie，也不跨网站追踪你。"],
      ["li", "Stored in your browser only: your favourites, recently played games, language, studio projects when you're signed out, settings, and game saves when you're signed out. This stays on your device; clearing your browser data removes it.", "只存在你的浏览器里：收藏、最近玩过的游戏、语言、未登录时的工作室项目、设置、未登录时的游戏存档。这些只留在你的设备上，清除浏览器数据就会删除。"],
      ["li", "Fonts load from Google Fonts, so Google sees your IP address when your browser fetches them.", "字体从 Google Fonts 加载，所以你的浏览器下载字体时，Google 会看到你的 IP 地址。"],
      ["li", "Games listed from other sites, and their cover images, load from their creators' sites. Those sites have their own privacy policies.", "收录的其他网站的游戏及其封面图从作者的网站加载，这些网站有自己的隐私政策。"]
    ]},
    {"id": "account", "h": ["3. When you use the studio", "3. 使用工作室时"], "body": [
      ["li", "Account: your email address (to sign you in), your display name, and your sign-in sessions. We store only a one-way hash of each session token. The sign-in token in your browser is kept in local storage, not a cookie.", "账号：你的邮箱（用于登录）、显示名、登录会话。每个会话令牌我们只存它的单向哈希值。浏览器里的登录令牌存在本地存储里，不是 cookie。"],
      ["li", "Credits and payments: your balance and its history, and for each purchase the pack, amount, status and Stripe's payment reference. Card details go to Stripe, never to us.", "credits 和付款：你的余额和变动记录；每笔购买记录充值包、金额、状态和 Stripe 的付款编号。卡号等信息直接交给 Stripe，不经过我们。"],
      ["li", "What you make: your projects (ideas, chat, plan, game code and versions), assets you upload, and small thumbnails of reference images you attach (the full image is sent to the AI model for that request, not stored). For published games: the game, its cover and a short gameplay clip, likes, leaderboard scores, cloud saves and play counts.", "你做的东西：你的项目（想法、对话、计划、游戏代码和各个版本）、你上传的素材、你附加的参考图的小缩略图（原图只在那次请求里发给 AI 模型，不保存）。已发布的游戏：游戏本身、封面和一小段游玩片段、点赞、排行榜成绩、云存档和游玩次数。"],
      ["li", "Usage records: for each generation, the model, its size in tokens, its cost and any error, for billing, refunds and our daily limits.", "使用记录：每次生成的模型、token 用量、成本和报错，用于计费、退款和每日上限。"],
      ["li", "Reports you send, linked to your account if you're signed in. A copyright or trademark claim also keeps the name, email address and signature you give, which only moderators see.", "你提交的举报，登录时会关联你的账号。版权或商标投诉还会保存你填写的名字、邮箱和签名，只有审核员能看到。"],
      ["li", "Abuse prevention: Cloudflare processes your IP address to deliver each request. We don't store IP addresses in our database; we keep short-lived counters keyed by a one-way hash of your IP (for rate limits and trial credits), and play counts use a daily one-way hash.", "防滥用：Cloudflare 处理你的 IP 地址来完成每个请求。我们的数据库不保存 IP 地址；只保存以 IP 单向哈希为键的短期计数（用于限速和试用 credits），游玩次数用每天变化的单向哈希统计。"]
    ]},
    {"id": "use", "h": ["4. How we use it", "4. 我们怎么用"], "body": [
      ["p", "To run Gamie: sign you in, save and publish your games, generate games with AI, bill credits and handle refunds, prevent abuse, moderate reports, and understand overall usage through counts. We don't sell your data, don't show ads, and don't use your games or prompts to train AI models.", "用来运行 Gamie：登录、保存和发布你的游戏、用 AI 生成游戏、扣费和退款、防滥用、处理举报，以及通过计数了解整体使用情况。我们不卖你的数据，不放广告，也不用你的游戏或提示词训练 AI 模型。"]
    ]},
    {"id": "processors", "h": ["5. Services that help us", "5. 帮我们运行服务的服务商"], "body": [
      ["li", "Cloudflare: runs the studio backend, database and file storage, and the visitor statistics.", "Cloudflare：运行工作室后端、数据库和文件存储，以及访问统计。"],
      ["li", "OpenAI and Google (Gemini): the AI model providers. Your requests (idea, chat, plan, the current game code, the names and sizes of your assets, and any reference image) are sent to one of them to make your game, with an anonymous ID instead of your name or email. Under their API terms they don't train their models on this data. Before a request reaches the model, its text and any reference image are checked by OpenAI's content moderation service, and requests that break our content rules are turned away.", "OpenAI 和 Google（Gemini）：AI 模型服务商。你的请求（想法、对话、计划、当前游戏代码、素材的名字和尺寸，以及参考图）会发给其中一家来生成游戏，只带一个匿名编号，不带你的名字或邮箱。按照它们的 API 条款，它们不会用这些数据训练模型。请求在发给模型之前，里面的文字和参考图会先经过 OpenAI 的内容审核服务检查，违反我们内容规范的请求会被拒绝。"],
      ["li", "Resend: sends the sign-in code to your email address.", "Resend：把登录验证码发到你的邮箱。"],
      ["li", "Stripe: processes payments. It receives your email address and payment details.", "Stripe：处理付款，会收到你的邮箱和付款信息。"],
      ["li", "GitHub Pages: hosts this website. Google Fonts: serves the typefaces.", "GitHub Pages：托管本网站。Google Fonts：提供字体。"],
      ["p", "These providers may process data in the United States and other countries.", "这些服务商可能在美国和其他国家处理数据。"]
    ]},
    {"id": "public", "h": ["6. What is public", "6. 哪些是公开的"], "body": [
      ["p", "Your display name, the games you publish, and your leaderboard scores are visible to everyone. Your email address is never shown publicly.", "你的显示名、你发布的游戏和你的排行榜成绩所有人都能看到。你的邮箱永远不会公开显示。"]
    ]},
    {"id": "keep", "h": ["7. How long we keep it", "7. 保存多久"], "body": [
      ["li", "Account data: while your account exists.", "账号数据：账号存在期间一直保存。"],
      ["li", "Projects and assets: until you delete them. Deleting a project removes its versions, assets and published game. A game a moderator hid is kept as a record.", "项目和素材：保存到你删除为止。删除项目会删掉它的所有版本、素材和已发布的游戏。被审核员下架的游戏会保留作为记录。"],
      ["li", "Sign-in codes expire after 10 minutes; sign-in sessions after 30 days; rate-limit counters within a day.", "登录验证码 10 分钟后失效；登录会话 30 天后失效；限速计数一天内过期。"],
      ["li", "Payment records: as long as tax and accounting law requires.", "付款记录：按税务和会计法规要求的期限保存。"]
    ]},
    {"id": "rights", "h": ["8. Your choices and rights", "8. 你的选择和权利"], "body": [
      ["p", "In the studio you can download any game, delete projects and assets, unpublish games, change your display name, revoke access tokens and sign out. To get a copy of your data, correct it, or delete your account and everything in it, contact us via {contact}; we will answer within 30 days. Depending on where you live (for example under the GDPR in the EU and UK, or in California) you may have further rights; we honour these requests wherever you live.", "在工作室里，你可以下载任何游戏、删除项目和素材、取消发布、修改显示名、撤销访问令牌、退出登录。如果想要一份你的数据、更正数据，或删除账号和其中的全部内容，请通过 {contact} 联系我们，我们会在 30 天内答复。根据你所在的地方（例如欧盟和英国的 GDPR，或美国加州），你可能还有其他权利；无论你在哪里，我们都会处理这类请求。"]
    ]},
    {"id": "children", "h": ["9. Children", "9. 儿童"], "body": [
      ["p", "Accounts are for people aged 13 and over. If we learn that a child under 13 has an account, we will delete it and its data.", "账号只面向 13 岁及以上的人。如果我们发现有未满 13 岁的儿童注册了账号，会删除该账号和它的数据。"]
    ]},
    {"id": "security", "h": ["10. Security", "10. 安全"], "body": [
      ["p", "Connections use HTTPS, sign-in and access tokens are stored only as hashes, and published games run in a sandbox that can't reach your account. No system is perfect; if we learn of a breach that affects you, we will tell you.", "连接使用 HTTPS，登录令牌和访问令牌只以哈希形式保存，已发布的游戏运行在碰不到你账号的沙盒里。没有绝对安全的系统；如果发生影响到你的数据泄露，我们会通知你。"]
    ]},
    {"id": "changes", "h": ["11. Changes", "11. 修改"], "body": [
      ["p", "We may update this policy. The date at the top shows the latest version, and we will point out important changes on the site.", "我们可能更新本政策。页面顶部的日期就是最新版本，重要的修改会在网站上说明。"]
    ]}
  ]
},
"takedown": {
  "title": ["Copyright and takedowns", "版权与下架"],
  "lead": ["How to report a game, how rights holders get a game taken down, and how creators appeal.", "怎么举报游戏，权利人怎么让游戏下架，创作者怎么申诉。"],
  "sections": [
    {"id": "approach", "h": ["1. How Gamie handles other people's work", "1. Gamie 怎么处理别人的作品"], "body": [
      ["p", "Gamie doesn't limit what people make: you describe a game and the studio builds it. In return, we act on complaints. If a game on Gamie uses your work without permission, tell us and a moderator takes it down. This is the same notice-and-takedown approach other creator platforms use.", "Gamie 不限制大家做什么：你描述一款游戏，工作室就把它做出来。相应地，我们认真处理投诉。如果 Gamie 上的游戏未经许可用了你的作品，告诉我们，审核员会把它下架。这和其他创作者平台用的“通知—下架”做法一样。"],
      ["p", "Creators are responsible for what they publish (see the [content rules](#/terms/rules)). We don't check every game before it goes live, so reports are how problems reach us.", "创作者要对自己发布的内容负责（见[内容规范](#/terms/rules)）。我们不会在每款游戏上线前逐一检查，所以问题主要靠举报传到我们这里。"]
    ]},
    {"id": "report", "h": ["2. Report a game", "2. 举报一款游戏"], "body": [
      ["p", "Every published game has a Report button on its page. Pick what's wrong:", "每款已发布游戏的页面上都有举报按钮。选一个问题："],
      ["li", "Copyright: it copies art, music, characters, code or a game that belongs to someone else.", "版权：抄了属于别人的美术、音乐、角色、代码或游戏。"],
      ["li", "Trademark: it uses someone's name or logo in a way that confuses people about who made it.", "商标：用了别人的名字或 logo，让人误会是谁做的。"],
      ["li", "Harmful or illegal: it breaks the content rules, harms players, or is illegal.", "有害或违法：违反内容规范、伤害玩家或违法。"],
      ["li", "Broken: it doesn't load or can't be played.", "坏了：打不开或玩不了。"],
      ["li", "Something else, with a few words about it.", "其他问题，写几句说明。"],
      ["p", "You don't need an account to report. Each person's reports on a game count once, and reports are rate-limited so they can't be used to flood us.", "举报不需要账号。同一个人对同一款游戏的举报只算一次；举报有频率限制，不能用来刷屏。"]
    ]},
    {"id": "claim-rules", "h": ["3. Copyright and trademark claims", "3. 版权和商标投诉"], "body": [
      ["p", "If you own the rights to a work, or act for the owner, file a claim: choose Copyright or Trademark in the Report dialog and tick \"I own the rights or act for the owner\", or use the form at the bottom of this page. A complete claim has:", "如果你是作品的权利人或代表权利人，请提交投诉：在举报窗口里选“版权”或“商标”，再勾选“我是权利人或代表权利人”；也可以用本页底部的表单。完整的投诉包括："],
      ["li", "The game on Gamie (its link).", "Gamie 上的那款游戏（链接）。"],
      ["li", "The original work: a link to it, or a description we can check.", "原作品：链接，或者我们能核实的描述。"],
      ["li", "Your full name or your organisation's name, and an email address where we can reach you about this claim.", "你的全名或机构名称，以及我们能就这件事联系到你的邮箱。"],
      ["li", "A statement that you believe in good faith the use isn't authorised by the owner or the law, and that the information is accurate and you are the owner or allowed to act for them.", "一段声明：你真诚地认为这种使用没有得到权利人或法律的许可，所填信息准确，并且你是权利人或有权代表权利人。"],
      ["li", "Your signature (type your full name).", "你的签名（输入全名）。"],
      ["p", "Only moderators see your contact details. Don't file claims you know are false: we ignore claims from people who misuse this process.", "只有审核员能看到你的联系方式。不要提交你明知不实的投诉：滥用这个流程的人，我们不再受理他们的投诉。"]
    ]},
    {"id": "next", "h": ["4. What happens next", "4. 接下来会怎样"], "body": [
      ["li", "A moderator reviews every report and claim by hand. Claims and appeals go to the top of the queue.", "审核员会逐条人工处理举报和投诉。投诉和申诉排在最前面。"],
      ["li", "If the claim is complete and the game uses the work, we hide the game. It leaves the feed and search, and its page and play link show that it was removed and why (for example, \"after a copyright complaint\").", "如果投诉完整、游戏确实用了这件作品，我们会下架游戏。它会从游戏列表和搜索里消失，游戏页和游玩链接会显示已下架和原因（比如“因版权投诉”）。"],
      ["li", "If a report doesn't hold up, the game stays up and the report is closed.", "如果举报不成立，游戏保留，举报关闭。"],
      ["li", "Every action is logged: who acted, when and why.", "每个操作都有记录：谁处理的、什么时候、为什么。"]
    ]},
    {"id": "appeal", "h": ["5. If your game was taken down", "5. 如果你的游戏被下架"], "body": [
      ["p", "Open your game's page while signed in: it shows why the game was removed and an Appeal button. Say why the game should come back (for example, you made everything in it, or you have permission). For a copyright or trademark takedown, you also confirm in good faith that it was removed by mistake. A moderator reviews the appeal and either restores the game or keeps it down. You can have one open appeal at a time.", "登录后打开你的游戏页：上面会写明下架原因，并有一个申诉按钮。说明为什么游戏应该恢复（比如里面的东西全是你做的，或者你有授权）。如果是因版权或商标下架，你还要真诚地确认它是被误下架的。审核员会处理申诉，恢复游戏或维持下架。同一时间只能有一个待处理的申诉。"],
      ["p", "Accounts that keep publishing other people's work can lose the ability to publish.", "反复发布别人作品的账号，可能会被禁止发布。"]
    ]},
    {"id": "harmful", "h": ["6. Harmful or illegal content", "6. 有害或违法内容"], "body": [
      ["p", "Report it from the game's page. We remove games that break the [content rules](#/terms/rules), and can block accounts that publish them. If someone is in immediate danger, contact your local emergency services first.", "在游戏页上举报。违反[内容规范](#/terms/rules)的游戏我们会下架，发布这类游戏的账号可能被封禁。如果有人正处在紧急危险中，请先联系当地的紧急服务。"]
    ]},
    {"id": "listed", "h": ["7. Games listed from other sites", "7. 收录自其他网站的游戏"], "body": [
      ["p", "Play and Discover also link to games hosted on their creators' own sites. We never copy or host those games. If one is yours, use \"Is this yours?\" on its page to claim it or ask us to remove it: we honour removal requests from creators without questions.", "Play 和发现页也会链接到托管在作者自己网站上的游戏。我们从不复制或托管这些游戏。如果其中有你的作品，在它的页面上点“是你的吗？”来认领，或要求我们下架：作者的下架请求我们一律照办。"]
    ]},
    {"id": "claim", "h": ["8. File a claim", "8. 提交投诉"], "body": [
      ["p", "Use the Report button on the game's page, or the form below.", "用游戏页上的举报按钮，或者下面的表单。"]
    ]}
  ]
}
};
