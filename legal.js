// Gamie's terms, privacy policy and takedown policy. One copy, used by the app (#/terms, #/privacy, #/takedown; app.js loads
// this file on demand) and by tools/build_share.py for the static pages s/terms/, s/privacy/ and s/takedown/. Keep it plain JSON after
// the "window.PB_LEGAL = " prefix: the build script parses it.
// Blocks: ["p", text] paragraph, ["li", text] list item (neighbours join into one list).
// Inline: [text](url) link; {contact} how to reach us (CONTACT_EMAIL in app.js, else the report button);
// {{text}} a placeholder the owner still has to fill in (shown highlighted).
window.PB_LEGAL = {
"updated": "2026-12-09",
"terms": {
  "title": "Terms of Service",
  "lead": "The rules for using Gamie: playing games, making them in the studio, publishing them and buying credits. Content rules and refunds are part of these terms.",
  "sections": [
    {"id": "about", "h": "1. Who we are", "body": [
      ["p", "Gamie is a website where you can play AI-made web games and make your own with an AI game studio. Gamie is run by {{operator's legal name and address, to be added before payments open}} (\"we\", \"us\")."],
      ["p", "By using Gamie you agree to these terms and to our [Privacy Policy](#/privacy). If you don't agree, please don't use Gamie. The parts about accounts, credits and publishing apply when you use the studio."]
    ]},
    {"id": "age", "h": "2. Who can use Gamie", "body": [
      ["p", "You must be at least 13 years old to create an account. If you are under the age of adulthood where you live, a parent or guardian must agree to these terms for you and must approve any purchase."]
    ]},
    {"id": "account", "h": "3. Your account", "body": [
      ["li", "You sign in with a one-time code sent to your email. Keep that inbox secure: anyone who can read it can sign in as you."],
      ["li", "One account per person. Don't create extra accounts to collect free trial credits, and don't use temporary email addresses."],
      ["li", "Your display name is public (it shows on games you publish and on leaderboards). Don't impersonate anyone."],
      ["li", "Access tokens for coding agents act as you. Keep them secret and revoke any you no longer use."],
      ["li", "We may suspend or close accounts that break these terms."]
    ]},
    {"id": "listed", "h": "4. Games from other sites", "body": [
      ["p", "Games listed in Play and Discover belong to their creators. We link to the creator's own page and show the cover image they publish; we don't copy or host those games. When you play one, it runs from the creator's site and their terms and privacy policy apply. Creators can claim or remove a listing at any time."]
    ]},
    {"id": "yours", "h": "5. What you make", "body": [
      ["p", "As between you and us, you own the games you make on Gamie, including your prompts and the assets you upload. We don't claim ownership of them."],
      ["p", "So that we can run the service, you give us permission to store, process and copy your projects, and to send them to our AI model provider to carry out your requests. When you publish a game, you also give us a worldwide, non-exclusive, royalty-free licence to host it, show it, let anyone play it, make a cover image and a short gameplay clip from it, and feature it on Gamie and in posts that promote Gamie."],
      ["p", "Published games can be remixed: other people can start their own project from your game on Gamie, and the remix shows a link back to yours. You can unpublish your game at any time; that stops new plays and remixes, but remixes people already made stay theirs."],
      ["p", "Games are made with AI. The result can have mistakes or bugs, and it can look like other works. Check what you publish: you are responsible for your published games and for having the rights to everything you put into them."]
    ]},
    {"id": "rules", "h": "6. Content rules", "body": [
      ["p", "These rules apply to everything you make, upload or publish on Gamie, including prompts, reference images, assets, game titles and descriptions. Don't make or publish:"],
      ["li", "Anything that infringes someone else's rights, including fan games that use other people's characters, names, logos, music or art without permission, and copies of existing games."],
      ["li", "Sexual or pornographic content, and anything that sexualises minors."],
      ["li", "Hate, harassment or threats against people or groups, and content that promotes violent extremism, self-harm or terrorism."],
      ["li", "Content about real people that is defamatory or invades their privacy."],
      ["li", "Games that harm players or the site: malware, phishing, crypto mining, collecting passwords or personal data, tracking players, or trying to break out of the game sandbox."],
      ["li", "Real-money gambling, scams, spam, or anything illegal where you or your players are."],
      ["p", "Every published game has a Report button. Moderators review reports and can hide a game, and block an account from publishing (which also hides its games). Rights holders can file a copyright or trademark claim from the Report button or the [takedown page](#/takedown). If your game was taken down and you think we got it wrong, appeal from the game's page. How this works: [Copyright and takedowns](#/takedown)."]
    ]},
    {"id": "credits", "h": "7. Credits, payments and refunds", "body": [
      ["li", "Credits are prepaid units you spend on AI generations in the studio. Every action shows its expected cost before you spend anything, and you pay what the generation really used, which is usually a bit less."],
      ["li", "Credits have no cash value. They can't be exchanged for money, sold or moved to another account. Purchased credits don't expire while Gamie operates."],
      ["li", "Free trial credits are a gift for trying Gamie: one trial per person. We may not grant them (for example to temporary email addresses, or to many new accounts from one network on the same day) and may remove trial credits obtained by breaking these terms."],
      ["li", "A generation that fails is refunded automatically, and so is one you stop. A few fixes for errors the game reports are free each day."],
      ["li", "To keep costs under control, free trial generations and free fixes can pause for the rest of the day when Gamie's total daily usage reaches its limit. Accounts that bought credits have a higher limit."],
      ["li", "Payments are processed by Stripe. We never see or store your card number."],
      ["li", "Refunds: if a payment went through but your credits didn't arrive, or you were charged for something that didn't work, contact us via {contact} and we'll put it right. Unused purchased credits can be refunded on request within {{14 days, to be confirmed}} of purchase. Credits already spent can't be refunded, except where the law says otherwise."]
    ]},
    {"id": "use", "h": "8. Fair use of the service", "body": [
      ["p", "Don't try to get around limits or prices, sign up automatically, overload or attack the service, scrape it at scale, or use Gamie to break the law. We may rate-limit, pause or block use that harms the service or other people."]
    ]},
    {"id": "service", "h": "9. The service, changes and liability", "body": [
      ["p", "Gamie is provided as it is and as available. We work to keep it running and your work safe, but we can't promise it will always be available, error-free, or that AI output will be what you wanted. Keep a copy of games that matter to you (the studio can download any game as an HTML file)."],
      ["p", "We may change or stop features. If we close the studio, we will give notice on the site first."],
      ["p", "To the extent the law allows, we are not liable for indirect or consequential losses, and our total liability to you is limited to what you paid us in the 12 months before the claim. Nothing in these terms limits rights you have under consumer law that can't be limited."],
      ["p", "These terms are governed by the laws of {{country or state, to be added}}."]
    ]},
    {"id": "changes", "h": "10. Changes to these terms", "body": [
      ["p", "We may update these terms. The date at the top shows the latest version. For important changes we will tell you on the site before they apply. If you keep using Gamie after a change, you accept the new terms."]
    ]},
    {"id": "contact", "h": "11. Contact", "body": [
      ["p", "Questions about these terms: {contact}."]
    ]}
  ]
},
"privacy": {
  "title": "Privacy Policy",
  "lead": "What Gamie collects, why, who helps us run the service, and the choices you have. We keep it small: no ads, no selling your data, no tracking cookies.",
  "sections": [
    {"id": "who", "h": "1. Who is responsible", "body": [
      ["p", "Gamie is run by {{operator's legal name and address, to be added before payments open}}. For anything about your data, contact us via {contact}."]
    ]},
    {"id": "browse", "h": "2. When you browse and play", "body": [
      ["li", "Visitor statistics: we use Cloudflare Web Analytics, which counts page views, referring sites, countries and browser types without cookies and without following you across sites."],
      ["li", "Stored in your browser only: your favourites, recently played games, language, studio projects when you're signed out, settings, and game saves when you're signed out. This stays on your device; clearing your browser data removes it."],
      ["li", "Fonts load from Google Fonts, so Google sees your IP address when your browser fetches them."],
      ["li", "Games listed from other sites, and their cover images, load from their creators' sites. Those sites have their own privacy policies."]
    ]},
    {"id": "account", "h": "3. When you use the studio", "body": [
      ["li", "Account: your email address (to sign you in), your display name, and your sign-in sessions. We store only a one-way hash of each session token. The sign-in token in your browser is kept in local storage, not a cookie."],
      ["li", "Credits and payments: your balance and its history, and for each purchase the pack, amount, status and Stripe's payment reference. Card details go to Stripe, never to us."],
      ["li", "What you make: your projects (ideas, chat, plan, game code and versions), assets you upload, and small thumbnails of reference images you attach (the full image is sent to the AI model for that request, not stored). For published games: the game, its cover and a short gameplay clip, likes, leaderboard scores, cloud saves and play counts."],
      ["li", "Usage records: for each generation, the model, its size in tokens, its cost and any error, for billing, refunds and our daily limits."],
      ["li", "Reports you send, linked to your account if you're signed in. A copyright or trademark claim also keeps the name, email address and signature you give, which only moderators see."],
      ["li", "Abuse prevention: Cloudflare processes your IP address to deliver each request. We don't store IP addresses in our database; we keep short-lived counters keyed by a one-way hash of your IP (for rate limits and trial credits), and play counts use a daily one-way hash."]
    ]},
    {"id": "use", "h": "4. How we use it", "body": [
      ["p", "To run Gamie: sign you in, save and publish your games, generate games with AI, bill credits and handle refunds, prevent abuse, moderate reports, and understand overall usage through counts. We don't sell your data, don't show ads, and don't use your games or prompts to train AI models."]
    ]},
    {"id": "processors", "h": "5. Services that help us", "body": [
      ["li", "Cloudflare: runs the studio backend, database and file storage, and the visitor statistics."],
      ["li", "OpenAI and Google (Gemini): the AI model providers. Your requests (idea, chat, plan, the current game code, the names and sizes of your assets, and any reference image) are sent to one of them to make your game, with an anonymous ID instead of your name or email. Under their API terms they don't train their models on this data. Before a request reaches the model, its text and any reference image are checked by OpenAI's content moderation service, and requests that break our content rules are turned away."],
      ["li", "Resend: sends the sign-in code to your email address."],
      ["li", "Stripe: processes payments. It receives your email address and payment details."],
      ["li", "GitHub Pages: hosts this website. Google Fonts: serves the typefaces."],
      ["p", "These providers may process data in the United States and other countries."]
    ]},
    {"id": "public", "h": "6. What is public", "body": [
      ["p", "Your display name, the games you publish, and your leaderboard scores are visible to everyone. Your email address is never shown publicly."]
    ]},
    {"id": "keep", "h": "7. How long we keep it", "body": [
      ["li", "Account data: while your account exists."],
      ["li", "Projects and assets: until you delete them. Deleting a project removes its versions, assets and published game. A game a moderator hid is kept as a record."],
      ["li", "Sign-in codes expire after 10 minutes; sign-in sessions after 30 days; rate-limit counters within a day."],
      ["li", "Payment records: as long as tax and accounting law requires."]
    ]},
    {"id": "rights", "h": "8. Your choices and rights", "body": [
      ["p", "In the studio you can download any game, delete projects and assets, unpublish games, change your display name, revoke access tokens and sign out. To get a copy of your data, correct it, or delete your account and everything in it, contact us via {contact}; we will answer within 30 days. Depending on where you live (for example under the GDPR in the EU and UK, or in California) you may have further rights; we honour these requests wherever you live."]
    ]},
    {"id": "children", "h": "9. Children", "body": [
      ["p", "Accounts are for people aged 13 and over. If we learn that a child under 13 has an account, we will delete it and its data."]
    ]},
    {"id": "security", "h": "10. Security", "body": [
      ["p", "Connections use HTTPS, sign-in and access tokens are stored only as hashes, and published games run in a sandbox that can't reach your account. No system is perfect; if we learn of a breach that affects you, we will tell you."]
    ]},
    {"id": "changes", "h": "11. Changes", "body": [
      ["p", "We may update this policy. The date at the top shows the latest version, and we will point out important changes on the site."]
    ]}
  ]
},
"takedown": {
  "title": "Copyright and takedowns",
  "lead": "How to report a game, how rights holders get a game taken down, and how creators appeal.",
  "sections": [
    {"id": "approach", "h": "1. How Gamie handles other people's work", "body": [
      ["p", "Gamie doesn't limit what people make: you describe a game and the studio builds it. In return, we act on complaints. If a game on Gamie uses your work without permission, tell us and a moderator takes it down. This is the same notice-and-takedown approach other creator platforms use."],
      ["p", "Creators are responsible for what they publish (see the [content rules](#/terms/rules)). We don't check every game before it goes live, so reports are how problems reach us."]
    ]},
    {"id": "report", "h": "2. Report a game", "body": [
      ["p", "Every published game has a Report button on its page. Pick what's wrong:"],
      ["li", "Copyright: it copies art, music, characters, code or a game that belongs to someone else."],
      ["li", "Trademark: it uses someone's name or logo in a way that confuses people about who made it."],
      ["li", "Harmful or illegal: it breaks the content rules, harms players, or is illegal."],
      ["li", "Broken: it doesn't load or can't be played."],
      ["li", "Something else, with a few words about it."],
      ["p", "You don't need an account to report. Each person's reports on a game count once, and reports are rate-limited so they can't be used to flood us."]
    ]},
    {"id": "claim-rules", "h": "3. Copyright and trademark claims", "body": [
      ["p", "If you own the rights to a work, or act for the owner, file a claim: choose Copyright or Trademark in the Report dialog and tick \"I own the rights or act for the owner\", or use the form at the bottom of this page. A complete claim has:"],
      ["li", "The game on Gamie (its link)."],
      ["li", "The original work: a link to it, or a description we can check."],
      ["li", "Your full name or your organisation's name, and an email address where we can reach you about this claim."],
      ["li", "A statement that you believe in good faith the use isn't authorised by the owner or the law, and that the information is accurate and you are the owner or allowed to act for them."],
      ["li", "Your signature (type your full name)."],
      ["p", "Only moderators see your contact details. Don't file claims you know are false: we ignore claims from people who misuse this process."]
    ]},
    {"id": "next", "h": "4. What happens next", "body": [
      ["li", "A moderator reviews every report and claim by hand. Claims and appeals go to the top of the queue."],
      ["li", "If the claim is complete and the game uses the work, we hide the game. It leaves the feed and search, and its page and play link show that it was removed and why (for example, \"after a copyright complaint\")."],
      ["li", "If a report doesn't hold up, the game stays up and the report is closed."],
      ["li", "Every action is logged: who acted, when and why."]
    ]},
    {"id": "appeal", "h": "5. If your game was taken down", "body": [
      ["p", "Open your game's page while signed in: it shows why the game was removed and an Appeal button. Say why the game should come back (for example, you made everything in it, or you have permission). For a copyright or trademark takedown, you also confirm in good faith that it was removed by mistake. A moderator reviews the appeal and either restores the game or keeps it down. You can have one open appeal at a time."],
      ["p", "Accounts that keep publishing other people's work can lose the ability to publish."]
    ]},
    {"id": "harmful", "h": "6. Harmful or illegal content", "body": [
      ["p", "Report it from the game's page. We remove games that break the [content rules](#/terms/rules), and can block accounts that publish them. If someone is in immediate danger, contact your local emergency services first."]
    ]},
    {"id": "listed", "h": "7. Games listed from other sites", "body": [
      ["p", "Play and Discover also link to games hosted on their creators' own sites. We never copy or host those games. If one is yours, use \"Is this yours?\" on its page to claim it or ask us to remove it: we honour removal requests from creators without questions."]
    ]},
    {"id": "claim", "h": "8. File a claim", "body": [
      ["p", "Use the Report button on the game's page, or the form below."]
    ]}
  ]
}
};
