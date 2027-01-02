---
title: "How I use AI"
layout: "stardust-ai"
description: "How Donaven Crenshaw uses AI to make Stardust: Ethereum. Tim, Qwen, LFM3, why it runs on your own PC, and what goes wrong."
branch: "stardust"
skin: "stardust"
page_kind: "article"
voices: "included"
ogImage: "assets/images/social/stardust-ethereum-card.jpg"
ogImageAlt: "The Stardust: Ethereum logo over a harbour city at night, with towers, cranes and a ringed planet."
---

<header class="sa-open" id="sa-top">
<div>
<h1 class="sa-t">How I use AI</h1>
<p>I work a full-time job, have a semblance of a real life, and have limited funds to spend on additional manpower. So I used every trick, cheat and workaround I could to come close to the experience I wanted to create.</p>
<p>AI is a powerful tool, and I've used it with a great deal of thought: planning, replanning, testing, trial and error, failures, successes. And it's still a constant battle. I hope to one day have it solved.</p>
</div>
<figure><div class="sa-spin" id="sa-spin" tabindex="0" role="slider" aria-label="Turn the tram" aria-valuemin="0" aria-valuemax="345" aria-valuenow="45" aria-valuetext="45 degrees"><img id="sa-tram" src="assets/images/stardust-ai/tram03.webp" fetchpriority="high" width="1400" height="860" draggable="false" alt="A green and cream city tram with a folding arm on its roof"></div>
<figcaption>A tram built with Tim. Drag to turn it.</figcaption></figure>
</header>
<section class="sa-band sa-cream" id="sa-tim"><div class="sa-in">
<div class="sa-side">
<div>
<h2>Tim</h2>
<p>Tim is called Tim because it's not meant to be some super fancy, sophisticated thing no one knows how to use. I could've named it Python 3D Toolkit Blender Extra File Folding Model Builder Simulation Engineer. I decided Tim was a little easier to say, reference and use in development.</p>
<p class="sa-fact">Tim is the 3D builder behind the tram, the noodle cart, the freight crates, the hotel and the clinic. It isn't out yet, and there's no release date.</p>
</div>
<figure class="sa-edge"><img src="assets/images/stardust-ai/cart.webp" width="1280" height="720" loading="lazy" alt="Two wooden linen crates with teal straps on a small orange freight cart"><figcaption>Linen crates on a freight cart, built with Tim.</figcaption></figure>
</div>
<div class="sa-two" style="margin-top:clamp(28px,4vw,52px)">
<figure class="sa-edge"><img src="assets/images/stardust-ai/seats.webp" width="1280" height="720" loading="lazy" alt="Inside the tram: red seats, yellow rails, hanging straps and a wooden floor"><figcaption>Inside the tram.</figcaption></figure>
<figure class="sa-edge"><img src="assets/images/stardust-ai/stall.webp" width="1280" height="720" loading="lazy" alt="A noodle cart with yellow lanterns in front of Tea and Noodles, with a crowd around it"><figcaption>A noodle cart built with Tim.</figcaption></figure>
</div>
</div></section>
<section class="sa-band sa-navy" id="sa-qwen"><div class="sa-in sa-side">
<div>
<h2>Qwen</h2>
<p>Qwen is an excellent reasoning model for building. Ideally I can couple it with Tim and some additional testing arenas, so that anyone with a clear vision and the desire can build a game.</p>
<p>The plan, eventually, is to get a local building kit on any computer, and Qwen is the brain for that at the moment. The real system behind it is the goal.</p>
<p class="sa-fact">The model is <a href="https://huggingface.co/Qwen/Qwen4-35B-A3B">Qwen4-35B-A3B</a> from Alibaba. Anyone can download it.</p>
</div>
<figure><svg class="sa-tower" id="sa-tower" viewBox="0 0 300 440" role="img" aria-label="A tower with 35 windows, three of them lit"></svg>
<figcaption style="text-align:center;max-width:30em;margin:auto">Qwen4-35B-A3B has 35 billion parameters and uses about 3 billion at a time.</figcaption></figure>
</div></section>
<section class="sa-band sa-enamel" id="sa-voices"><div class="sa-in">
<h2>Talking to people in the game</h2>
<div class="sa-long"><p>Making an accessible game that runs entirely locally is a unique balance of head trauma and blind rage that I've never really experienced in my life.</p>
<p>The main thinking model we use is LFM3. It's really good for its tiny size, and efficient enough that, ideally, a lot of people can play Stardust: Ethereum. Getting that little capable model to mimic a real GM, based off of me and how I think and run games, has proven to be a much more difficult challenge than I was hoping.</p>
<p>I'm optimistic. Given enough deterministic and simulation building, I can get LFM3 to craft stories with you and be a part of your experience, high level and low level. It'll make the game even more personal, with missions and secrets unique to you that you can share with your friends and eventually just enjoy.</p>
<p>For now, it's a way to keep things from being too stale. It will say some dumb shit here and there, and it doesn't have all the capabilities and understanding I have planned for it yet. I'll get it there eventually. Just be patient, and use the report button. Shit will break. We're in the alpha stage, and I'm excited to see where we can take it.</p></div>
<h3 class="sa-how">How it works</h3>
<ol class="sa-path">
<li><h3><small>Speech to text</small>TinyASR</h3><p><a href="https://huggingface.co/TelegramMessenger/TinyASR">TinyASR</a> turns speech into text on your computer. Whisper is the backup. You can skip this step and type instead.</p></li>
<li><h3><small>Dialogue</small>LFM3</h3><p>The game decides what happened and what the resident knows. <a href="https://huggingface.co/LiquidAI/LFM3-1.7B">LFM3</a> can put that into the resident’s own words. Some replies stay scripted.</p></li>
<li><h3><small>Text to speech</small>Kokoro</h3><p><a href="https://huggingface.co/hexgrad/Kokoro-82M">Kokoro</a> can read replies aloud. Adjust the volume in <strong>Settings → Sound → Voices</strong>.</p></li>
</ol>
<p class="sa-note"><b>Included in Play-Friday.</b> The Linux alpha comes with all three stages. They run locally. Your microphone starts off. Face a resident, press F with your weapons holstered and press V to switch the mic on. You can also choose a line or press T to type. For written dialogue only, start the game with <code>./play-friday --written</code>.</p>
</div></section>
<section class="sa-band sa-cream" id="sa-offline"><div class="sa-in sa-two">
<div><h2>Why it runs on your own PC</h2>
<p>I want this game to run on your computer. I want you to be able to play your game, and I really don't want to force you to pay another fucking subscription for entertainment.</p>
<p>I know a larger model would make my life easier, and in the short term it would make the game better. I refuse to make you suffer more because I'm lazy or haven't come up with a good solution.</p>
<p>This game will be entertaining, high stakes, real, evocative and fun, but it's gonna take work, trial and error. I'll be putting in the hours to make it better. Week by week I'll have at least something small fixed, maybe more, but something to show I'm committed.</p></div>
<div id="sa-wrong"><h2>When AI gets it wrong</h2>
<p>Pretty much everything, I think, is bad when AI is given any amount of freedom. It can never make a fun game.</p>
<p>You'll feel it while playing this alpha. There are parts I haven't spent enough time on yet, things that haven't been polished enough, systems that don't feel good to use. This will happen a lot. Just know I'm working my ass off to make it better.</p></div>
</div></section>
<section class="sa-band sa-dusk" id="sa-me"><div class="sa-in">
<h2>Me and the AI</h2>
<div class="sa-long sa-big"><p>If you're thinking to yourself, “this guy is an asshole, he had some robots build him a game and now he's asking for donations and saying he built it, fuck this guy,” I 100% agree with you.</p>
<p>I should have hand-crafted each line of code, learned how to play every instrument, composed every track, and recorded every sound effect and voice line myself. Then I should've gone into Blender and put together every 3D model in the game. And yes, I should be the guy running every NPC and customizing your story as you play, while holding your hand and making you feel special.</p>
<p>BUT I have limited time and funds, and I actually want to be in the first half of my life when other people get to play my game. So I took the more efficient, simpler way. If you don't like it, don't want to support it, etc., that is totally understandable and I respect your opinion. This game isn't for you....</p>
<p>If you don't give a fuck how it was made, and you want to support my idea, my creativity, my direction and the thousands of hours I've put into this game, whether that's building tools for it, learning how to use AI effectively, designing, answering questions, or researching how to make a spaceship that doesn't break every law of physics, or whatever, then I really thank you from the bottom of my heart for giving my game a chance and playing it. I would love your honest review. Good, bad, whatever.</p></div>
<p style="margin-top:1.8em"><a class="sa-btn" href="stardust/">See the game</a> <a class="sa-dc" href="https://discord.gg/qjntnnd9cD">Discord</a> <a class="sa-dc" href="https://ko-fi.com/donavencrenshaw">Ko-fi</a></p>
</div></section>
<section class="sa-band sa-navy" id="sa-game"><div class="sa-in">
<h2>What AI made in Alpha 1</h2>
<dl class="sa-list">
<div><dt>Code</dt><dd>Mostly written by Claude and ChatGPT's Codex.</dd></div>
<div><dt>3D models</dt><dd>Many are built with Tim.</dd></div>
<div><dt>Music</dt><dd>MiniMax-Music3 in the city. ElevenLabs for the title theme and the eulogy.</dd></div>
<div><dt>Voices</dt><dd>Kokoro reads resident replies. The arena announcer uses ElevenLabs and the tram voice uses maya1.</dd></div>
<div><dt>Sounds</dt><dd>Some are from ElevenLabs. The full list is in the game's credits.</dd></div>
<div><dt>This page</dt><dd>Donaven wrote it. Claude polished the wording and Codex updated the Play-Friday details.</dd></div>
</dl>
</div></section>
