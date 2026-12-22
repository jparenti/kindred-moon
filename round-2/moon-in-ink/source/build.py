#!/usr/bin/env python3
"""Builds the five pages. No dependencies: python3 source/build.py"""
import json
import pathlib

SRC = pathlib.Path(__file__).resolve().parent
SITE = SRC.parent
LOGO = json.loads((SRC / 'logo.json').read_text())
SUPERVISOR = 'Tara Forrest Greene'
NAV = [('who-i-work-with', 'Who I work with'), ('about', 'About'), ('fees', 'Fees and questions')]


def logo(kind, label=''):
    box, body = LOGO[kind]
    a11y = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return f'<svg viewBox="{box}" fill="currentColor" {a11y}>{body}</svg>'


def page(name, title, description, body):
    root = '' if name == 'index' else '../'
    here = lambda n: ' aria-current="page"' if n == name else ''
    links = '\n    '.join(f'<a href="{root}{n}/"{here(n)}>{t}</a>' for n, t in NAV)
    html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#091321">
<link rel="icon" href="{root}img/icon.svg" type="image/svg+xml">
<link rel="preload" href="{root}fonts/newsreader-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{root}css/site.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body class="page-{name}">
<a class="skip" href="#main">Skip to content</a>
<header class="head">
  <a class="logo" href="{root or './'}" aria-label="Kindred Moon Counseling, home">{logo('stacked')}</a>
  <button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav id="nav" aria-label="Main">
    {links}
    <a class="btn line" href="{root}contact/"{here('contact')}>Get in touch</a>
  </nav>
</header>
<main id="main">
{body.replace('{{root}}', root).strip()}
</main>
<footer class="foot">
  <div class="cols">
    <p>Francesca Parenti, AMFT, is an Associate Marriage and Family Therapist practicing under the supervision of {SUPERVISOR}, an AAMFT approved supervisor.</p>
    <p>5226 Main St, Suite D1<br>Spring Hill, TN 37174<br>Online anywhere in Tennessee</p>
    <p><a href="{root}who-i-work-with/">Who I work with</a><br><a href="{root}about/">About</a><br><a href="{root}fees/">Fees and questions</a><br><a href="{root}contact/">Get in touch</a></p>
    <p>If you’re in crisis, call or text <a href="tel:988">988</a> any time. In an emergency, call <a href="tel:911">911</a>.</p>
  </div>
  <div class="wordmark">{logo('line', 'Kindred Moon')}</div>
</footer>
<script src="{root}js/art.js" defer></script>
<script src="{root}js/site.js" defer></script>
</body>
</html>
'''
    out = SITE / 'index.html' if name == 'index' else SITE / name / 'index.html'
    out.parent.mkdir(exist_ok=True)
    out.write_text(html)


MOON = '<img class="moon" src="{{root}}img/moon-1500.webp" srcset="{{root}}img/moon-820.webp 820w, {{root}}img/moon-1500.webp 1500w" sizes="(max-width: 760px) 70vw, 32vw" width="1500" height="1500" alt="">'
HANDS = f'''<div class="print hands" data-reach>{MOON}<img class="lay left" src="{{{{root}}}}img/hand-left.svg" alt=""><img class="lay right" src="{{{{root}}}}img/hand-right.svg" alt=""></div>'''
WAYS = [
    ('Attachment', 'How you learned to be close to people, and how to make it feel safer. This one runs under everything else.'),
    ('Family systems', 'You make more sense in context, so we look at the whole family and not one “problem” person.'),
    ('Internal Family Systems (IFS)', 'Getting to know the different parts of you, including the one that’s always bracing.'),
    ('Emotionally Focused Therapy (EFT)', 'Finding the feeling underneath the argument, or the silence.'),
    ('Acceptance and Commitment Therapy (ACT)', 'Making room for hard feelings while you still do what matters to you.'),
    ('Cognitive Behavioral Therapy (CBT)', 'Noticing the thoughts that run on autopilot, and testing them.'),
    ('Narrative therapy', 'Separating you from the problem, and telling the story again.'),
]
CLOSE = '''
<section class="close dust">
  <img class="grown" src="{{root}}img/growing-ink.svg" alt="" loading="lazy">
  <div>
    <h2>Let’s start with <em>a conversation.</em></h2>
    <p>Tell me a little about what’s on your mind. We can figure out the next step together.</p>
    <a class="btn ink" href="{{root}}contact/">Get in touch</a>
  </div>
</section>'''

page('index', 'Kindred Moon Counseling | Therapy in Spring Hill, TN and online',
     'Counseling with Francesca Parenti, AMFT, for teens, women and families. In person in Spring Hill, Tennessee, and online across the state.', f'''
<section class="hero night">
  <div class="hero-text">
    <h1>There’s room <em>for you here.</em></h1>
    <p>Counseling for teens, women and families. In person in Spring Hill, and online across Tennessee.</p>
    <a class="btn dustbtn" href="{{{{root}}}}contact/">Get in touch</a>
  </div>
  {HANDS}
</section>

<section class="work paper">
  <div class="arch"><img class="moon" src="{{{{root}}}}img/moon-820.webp" width="820" height="820" alt="" loading="lazy"><img class="lay" src="{{{{root}}}}img/growing.svg" alt="" loading="lazy"></div>
  <div>
    <h2>Who I work with</h2>
    <ul class="rows">
      <li><a href="{{{{root}}}}who-i-work-with/#teens"><h3>Teens</h3><p>School, friendships and finding your own voice.</p></a></li>
      <li><a href="{{{{root}}}}who-i-work-with/#women"><h3>Women</h3><p>New roles, old patterns and the changes nobody warned you about.</p></a></li>
      <li><a href="{{{{root}}}}who-i-work-with/#families"><h3>Families</h3><p>Listening and talking when things feel stuck.</p></a></li>
    </ul>
  </div>
</section>

<section class="turn night" data-turn aria-label="A drawing that comes together">
  <div class="stage">
    {MOON}
    <canvas aria-hidden="true"></canvas>
    <p class="say a">Up close, it can look like a mess.</p>
    <p class="say b">Turn it with someone, <em>and it starts to make sense.</em></p>
  </div>
</section>

<section class="meet paper">
  <img src="{{{{root}}}}img/francesca-1.webp" width="840" height="1001" loading="lazy" alt="Francesca on a mustard yellow couch in a green sweater and jeans, laughing at something off to the side.">
  <div>
    <h2>Hi, I’m Francesca.</h2>
    <p class="lead">We’re shaped by the people around us. So that’s where I start: with you, and the people you come from.</p>
    <p>I’m an associate marriage and family therapist. The relationship between us matters as much as any technique, and you’re a person here before you’re a client. Expect it to feel closer to a good talk in a coffee shop than a doctor’s appointment.</p>
    <a class="go" href="{{{{root}}}}about/">More about me</a>
  </div>
</section>

<section class="ways paper">
  <div><h2>How I work</h2><p>There are a few ways in. We’ll use the ones that fit you.</p></div>
  <ul>{''.join(f'<li><a href="{{{{root}}}}about/#how">{t}</a></li>' for t, _ in WAYS)}</ul>
</section>
{CLOSE}''')

THOUGHTS = [('My head won’t clock off.', 'Anxiety'), ('Everything takes more than I’ve got.', 'Depression'), ('I’m tired of being told to try harder.', 'ADHD and neurodivergence'),
            ('I thought I was over it.', 'Childhood trauma'), ('I’d like my moods to stop running the calendar.', 'Bipolar disorder'),
            ('This was supposed to feel exciting.', 'Big life changes'), ('It isn’t “just hormones.”', 'PMDD, perimenopause and menopause'),
            ('I don’t want to explain myself before we start.', 'LGBTQIA+ affirming')]
page('who-i-work-with', 'Who I work with | Kindred Moon Counseling',
     'Counseling for teens 16 and up, women and families: anxiety, depression, ADHD, childhood trauma, life changes and hormonal health.', f'''
<section class="open night">
  <img class="bird high" src="{{{{root}}}}img/bird-high.svg" alt="">
  <h1>Who I <em>work with</em></h1>
  <p>You don’t need the right words, or a diagnosis, to get in touch.</p>
</section>
<section class="people paper">
  <article id="teens"><h2>Teens</h2><div><p class="lead">School, friends, family, and working out who you are in the middle of it. You get your own space, with someone who won’t talk down to you.</p><p>Ages 16 and up. Parents are welcome to make the first call.</p></div></article>
  <article id="women"><h2>Women</h2><div><p class="lead">New roles, old patterns, and everybody needing something from you. This is an hour where nobody does.</p><p>I have a special interest in PMDD, perimenopause and menopause. They can change how you feel about everything, including yourself, and that gets taken seriously here.</p></div></article>
  <article id="families"><h2>Families</h2><div><p class="lead">When the same argument keeps coming around, we slow it down and look at how everyone fits together. It isn’t about who started it.</p><p>Parents and kids, grown siblings, whoever makes up yours. I don’t offer couples counseling.</p></div></article>
</section>
<section class="thoughts dust">
  <h2>Does any of this sound like you?</h2>
  <ul>{''.join(f'<li><p>{q}</p><span>{w}</span></li>' for q, w in THOUGHTS)}</ul>
</section>
<section class="aside paper"><h2>When I’m not the right fit</h2><p>I don’t work with couples or sex addiction, and I don’t offer faith-based counseling. If that’s what you’re looking for, tell me and I’ll help you find someone who does.</p></section>
{CLOSE.replace('close dust', 'close paper')}''')

page('about', 'About Francesca Parenti, AMFT | Kindred Moon Counseling',
     'Francesca Parenti is an Associate Marriage and Family Therapist in Spring Hill, Tennessee. Her work is attachment-based and down to earth.', f'''
<section class="hello night">
  <div><h1>Hi, I’m <em>Francesca.</em></h1>
  <p class="lead">I started Kindred Moon because I wanted a place where people at any stage of life could feel connected, seen and heard.</p></div>
  <figure><img src="{{{{root}}}}img/francesca-2.webp" width="820" height="820" alt="Francesca on a mustard couch with her arms around a brown and white dog in a flowered bandana."></figure>
</section>
<section class="name paper">
  <h2>We’re shaped by the people around us.</h2>
  <div><h3>Kindred</h3><p>It’s about family and relationships. People need each other to get by, so feeling safe with me comes first and the rest is built on that.</p></div>
  <div><h3>Moon</h3><p>Everybody has looked up at the same one. It goes dark, it fills out, it starts over, and nobody holds that against it.</p></div>
</section>
<section class="how dust" id="how">
  <div><h2>How I work</h2><p>My approach is integrative. That’s a formal way of saying I know several ways in, and we’ll use the ones that fit you.</p></div>
  <dl>{''.join(f'<div><dt>{t}</dt><dd>{d}</dd></div>' for t, d in WAYS)}</dl>
</section>
<section class="facts paper">
  <h2>Training and license</h2>
  <dl>
    <div><dt>License</dt><dd>Associate Marriage and Family Therapist (AMFT), Tennessee</dd></div>
    <div><dt>Supervision</dt><dd>I practice under the supervision of {SUPERVISOR}, an AAMFT approved supervisor.</dd></div>
  </dl>
</section>
{CLOSE}''')

ASK = [('Do I need to know what’s wrong first?', 'No. “I don’t know, I just feel off” is a fine place to start.'),
       ('What’s the first session like?', 'Mostly getting to know each other. We’ll talk about what brought you in and what you’d like to be different. You decide how much to share.'),
       ('Do you see couples?', 'No. I work with individuals and families. If you’re looking for couples counseling, I’m happy to help you find someone.'),
       ('What if we don’t click?', 'That’s what the first call is for. If I’m not the right person, I’ll say so and point you toward someone who might be.'),
       ('Do you take insurance?', 'No, I’m private pay only. There’s a sliding scale if you need it.'),
       ('Can we meet online?', 'Yes. I see people by video most of the week, anywhere in Tennessee. One day a week I’m in the Spring Hill office.'),
       ('What does AMFT mean?', f'Associate Marriage and Family Therapist. I practice under the supervision of {SUPERVISOR}, an AAMFT approved supervisor.')]
page('fees', 'Fees and questions | Kindred Moon Counseling',
     'Private pay counseling with a sliding scale, in Spring Hill and online across Tennessee, plus answers to common questions.', f'''
<section class="open night half">
  <img class="moon" src="{{{{root}}}}img/moon-1500.webp" width="1500" height="1500" alt="">
  <h1>Fees and <em>questions</em></h1>
  <p>If cost is what’s stopping you, bring it up. It’s an ordinary question here.</p>
</section>
<section class="facts paper">
  <h2>The practical part</h2>
  <dl>
    <div><dt>Sessions</dt><dd>Private pay. <span class="tbc">Rates to be added before launch.</span></dd></div>
    <div><dt>Sliding scale</dt><dd>Lower rates for people who need them. You only have to ask.</dd></div>
    <div><dt>In person</dt><dd>One day a week at 5226 Main St, Suite D1, Spring Hill, TN 37174</dd></div>
    <div><dt>Online</dt><dd>By video the rest of the week, anywhere in Tennessee. Your couch counts.</dd></div>
  </dl>
</section>
<section class="ask dust">
  <h2>Questions people ask</h2>
  <div>{''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in ASK)}</div>
</section>
{CLOSE.replace('close dust', 'close paper')}''')

page('contact', 'Get in touch | Kindred Moon Counseling', 'Write to Francesca Parenti, AMFT, to ask about counseling in Spring Hill or online in Tennessee.', f'''
<section class="contact">
  <div class="panel night">{HANDS}</div>
  <div class="sheet paper">
    <h1>Let’s start with <em>a conversation.</em></h1>
    <p>Your name and an email are all I need. I’ll write back to find a time for a first 15-minute call.</p>
    <form id="hello" novalidate>
      <div class="field"><label for="f-name">Your name</label><input id="f-name" name="name" autocomplete="name" aria-describedby="e-name"><p class="err" id="e-name"></p></div>
      <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" aria-describedby="e-email"><p class="err" id="e-email"></p></div>
      <fieldset><legend>Who is this for?</legend><div>
        <label><input type="radio" name="for" value="me" checked><span>Me</span></label><label><input type="radio" name="for" value="teen"><span>My teen</span></label><label><input type="radio" name="for" value="family"><span>My family</span></label><label><input type="radio" name="for" value="unsure"><span>Not sure yet</span></label>
      </div></fieldset>
      <div class="field"><label for="f-msg">What’s on your mind? <i>Optional</i></label><textarea id="f-msg" name="message" rows="3"></textarea></div>
      <button class="btn ink" type="submit">Send</button>
      <p class="fine">Share only what you’re comfortable putting in writing. This inbox isn’t watched around the clock.</p>
    </form>
    <p class="sent" role="status" tabindex="-1" hidden>Thank you. This is a design preview, so nothing was sent.</p>
  </div>
</section>''')
print('built')
