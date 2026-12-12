"use client";

import "./happiness.css";
import { useEffect, useRef, type CSSProperties } from "react";

/** 渐显延时：原页是内联 style="--d:.12s"，React 需要断言成 CSSProperties */
const delay = (d: string) => ({ "--d": d }) as CSSProperties;

interface Dot {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  a: number;
  ph: number;
  sp: number;
}

const TINTS = ["255,190,130", "250,150,180", "196,170,255", "255,208,140"];

export default function HappinessPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  /* 1) 滚动渐显 + 2) 阅读进度光带 + 3) 跟随鼠标的柔光 */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const items = Array.from(
      root.querySelectorAll<HTMLElement>(".reveal,.formula,.hp-ring")
    );
    let io: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window && !reduce) {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            e.target.classList.add("in");
            io?.unobserve(e.target);
          });
        },
        { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }
      );
      items.forEach((el) => io?.observe(el));
    } else {
      items.forEach((el) => el.classList.add("in"));
    }

    const bar = barRef.current;
    const progress = () => {
      if (!bar) return;
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, h.scrollTop / max) : 0})`;
    };
    window.addEventListener("scroll", progress, { passive: true });
    progress();

    const spot = spotRef.current;
    let raf: number | null = null;
    let tx = window.innerWidth / 2;
    let ty = window.innerHeight * 0.3;
    let cx = tx;
    let cy = ty;
    const follow = () => {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      spot?.style.setProperty("--mx", `${cx}px`);
      spot?.style.setProperty("--my", `${cy}px`);
      raf =
        Math.abs(tx - cx) > 0.5 || Math.abs(ty - cy) > 0.5
          ? requestAnimationFrame(follow)
          : null;
    };
    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!spot) return;
      spot.style.opacity = "1";
      if (!raf) raf = requestAnimationFrame(follow);
    };
    if (!reduce && spot && window.matchMedia("(hover:hover)").matches) {
      window.addEventListener("pointermove", onMove, { passive: true });
    }

    return () => {
      io?.disconnect();
      window.removeEventListener("scroll", progress);
      window.removeEventListener("pointermove", onMove);
      if (raf !== null) cancelAnimationFrame(raf);
    };
  }, []);

  /* 4) 漂浮的光斑 */
  useEffect(() => {
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0;
    let H = 0;
    let dots: Dot[] = [];
    let frame = 0;

    const sprites = TINTS.map((c) => {
      const s = document.createElement("canvas");
      s.width = s.height = 96;
      const g = s.getContext("2d");
      if (g) {
        const rg = g.createRadialGradient(48, 48, 0, 48, 48, 48);
        rg.addColorStop(0, `rgba(${c},.95)`);
        rg.addColorStop(0.42, `rgba(${c},.4)`);
        rg.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = rg;
        g.fillRect(0, 0, 96, 96);
      }
      return s;
    });

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const seed = () => {
      const n = window.innerWidth < 640 ? 14 : 26;
      dots = [];
      for (let i = 0; i < n; i++) {
        dots.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 10 + Math.random() * 34,
          vx: (Math.random() - 0.5) * 0.16,
          vy: -(0.1 + Math.random() * 0.32),
          a: 0.16 + Math.random() * 0.26,
          ph: Math.random() * 6.28,
          sp: 0.006 + Math.random() * 0.012,
        });
      }
    };
    const paint = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        d.x += d.vx;
        d.y += d.vy;
        if (d.y < -d.r * 2) {
          d.y = H + d.r;
          d.x = Math.random() * W;
        }
        if (d.x < -d.r * 2) d.x = W + d.r;
        if (d.x > W + d.r * 2) d.x = -d.r;
        ctx.globalAlpha = d.a * (0.55 + 0.45 * Math.sin(t * d.sp + d.ph));
        ctx.drawImage(sprites[i % 4], d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(paint);
    };

    const onResize = () => {
      resize();
      seed();
    };
    resize();
    seed();
    window.addEventListener("resize", onResize);
    frame = requestAnimationFrame(paint);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div className="hp-root hp-js" ref={rootRef}>
      <div className="bg" />
      <div className="orb a" />
      <div className="orb b" />
      <div className="orb c" />
      <canvas className="sparkles" ref={canvasRef} aria-hidden="true" />
      <div className="spot" ref={spotRef} aria-hidden="true" />
      <div className="bar" ref={barRef} />

      <div className="wrap">
        <header className="hero">
          <div className="halo" aria-hidden="true" />
          <div>
            <p className="eyebrow reveal">
              <i />
              幸福课 · 读书笔记
            </p>
            <h1 className="reveal" style={delay(".12s")}>
              幸福人生的三大要素
            </h1>
            <p className="lede reveal" style={delay(".24s")}>
              内容出自哈佛商学院教授 Arthur Brooks 的幸福课。
            </p>
            <nav className="trio reveal" style={delay(".36s")}>
              <a className="pill p1" href="#c1">
                <b>享受感</b>
                <i>enjoyment</i>
              </a>
              <a className="pill p2" href="#c2">
                <b>满足感</b>
                <i>satisfaction</i>
              </a>
              <a className="pill p3" href="#c3">
                <b>意义感</b>
                <i>meaning</i>
              </a>
            </nav>
          </div>
        </header>

        <main>
          <section className="chapter ch1" id="c1">
            <header className="ch-head reveal">
              <span className="num">01</span>
              <h2>
                享受感<em>enjoyment</em>
              </h2>
              <div>
                <span className="ch-sub">人 + 愉悦 + 回忆</span>
              </div>
              <hr />
            </header>
            <div className="sheet reveal" style={delay(".12s")}>
              <h3>快乐不等于幸福</h3>
              <p>
                人们追求幸福而不得，往往是因为一开始就追错了东西。我们想追的其实是愉悦、快乐、高兴、刺激——但这些东西和幸福并不画等号。在
                Arthur Brooks 看来，这些正面情绪是「幸福的香气」，是幸福的证据。
              </p>
              <p>
                打个比方：幸福是一朵花。有花，你一定能闻到花香；但闻到花香，旁边不见得真有一朵花——那可能是人工调和的香精、香水、香氛。如果你喧宾夺主，只顾着追那股味道，就会走错路，最后拿到的很可能是一个非天然的、工业制成的、迷惑你甚至对你有害的东西。
              </p>
              <p>
                所以，快乐只是证明你幸福的证据之一，而且是<strong>证据的碎片</strong>
                。人活着，不能单纯追求快乐。
              </p>

              <h3>三样东西缺一不可：人、愉悦、回忆</h3>
              <div className="formula">
                <span className="word res" style={delay(".05s")}>
                  <b>享受感</b>
                  <i>enjoyment</i>
                </span>
                <span className="op" style={delay(".2s")}>
                  =
                </span>
                <span className="word" style={delay(".3s")}>
                  <b>人</b>
                  <i>people</i>
                </span>
                <span className="op" style={delay(".45s")}>
                  +
                </span>
                <span className="word" style={delay(".55s")}>
                  <b>愉悦</b>
                  <i>pleasure</i>
                </span>
                <span className="op" style={delay(".7s")}>
                  +
                </span>
                <span className="word" style={delay(".8s")}>
                  <b>回忆</b>
                  <i>memory</i>
                </span>
              </div>
              <p>有人会问：我就不能一个人待着吗？</p>
              <p>
                可以。一个人大量时间读书、怡然自得，完全没问题。但这不影响你的人生里必须有一「趴」——那些值得回忆的高光时刻。你不用天天和那些人待在一起，但这种体验必须有，也许在你的人生里只有短短三天，你也需要它。
              </p>
              <p>
                把它具象化：你和喜欢的人去旅行，那趟旅程非常幸福、愉悦、快乐，你们之间留下许多人生高光式的回忆。这就是所谓的享受感。
              </p>

              <h3>长期不被看见，是有毒的</h3>
              <p>那为什么必须有人？</p>
              <p>
                如果一个人完全没有和人在一起的体验，长期处于 isolation——自我隔绝的状态，是有一定毒性的。人活在世上，其实是需要被看见的，这是写在人类基因里的东西。长时间不被看见，自己会出问题。
              </p>
              <p>
                一个人做快乐的事，虽然也可能有愉悦的体验，但本质上是一种「模拟亲密」。他举了个比较极端的例子：一个人在家看黄片，那是什么？模拟的两性亲密行为，也是模拟一种陪伴关系。时间长了，你会慢慢失去与人相处、与人亲近的能力。
              </p>

              <h3>但要警惕「感觉」</h3>
              <p>这里要警惕一样东西：感觉。</p>
              <p>
                感觉在九成的情况下是骗人的。因为人类繁衍生息了这么久，感觉只是一套信号系统，它只判断两件事——<strong>威胁</strong>和
                <strong>机会</strong>。
              </p>
              <p>
                远古时代，人为什么突然紧张？因为有威胁。为什么突然特别兴奋？因为有机会：可以摘到一颗果子，可以打到一只猎物。你所有的感觉，还是几万年前人类在狩猎时的配置。当感觉辨别出机会和威胁，它最终的目的是什么？是生存。它让你去繁衍、去囤积脂肪、让你活得更久。
              </p>
              <p>
                所以，生存这件事要求你做什么？尽量少受苦、尽量少动、尽量多补充脂肪。这就是为什么人一没事干、刷着剧，就愿意吃东西、愿意喝可乐、愿意补大量糖分。
              </p>
              <p>
                你的感觉只负责让你活着，而且活得更久。<strong>它不负责你快乐。</strong>
              </p>
              <p>千万不要追求感觉。追求感觉，就完全走错路了。</p>
            </div>
          </section>

          <section className="chapter ch2" id="c2">
            <header className="ch-head reveal">
              <span className="num">02</span>
              <h2>
                满足感<em>satisfaction</em>
              </h2>
              <div>
                <span className="ch-sub">痛苦越大，满足越大</span>
              </div>
              <hr />
            </header>
            <div className="sheet reveal" style={delay(".12s")}>
              <p>第二大要素是满足感，这里就绕不开痛苦。</p>
              <p>
                人类的机制是这样的：<strong>痛苦越大，克服之后的满足感越大。</strong>
                这有点像叔本华说的——人生要么无聊，要么痛苦。
              </p>
              <p>
                你的幸福或快乐是从哪来的？是在你克服痛苦的过程中来的。比如一场考试，考完那一瞬间，好高兴、好愉悦。
              </p>

              <h3>吃苦本身是有意义的</h3>
              <p>今天互联网上有很多话，听似有道理，却经不起推敲。比如「吃苦本身没意义」。</p>
              <p>
                但吃苦是有意义的。意义在哪里？<strong>在于它可以为你衡量获得感。</strong>
                本质上，你吃的苦越多，获得的那一瞬间你就越高兴。
              </p>
              <div className="aside">
                <p>
                  举个很简单的例子。如果我不让你做任何挣扎，公司里摆满巧克力，你想吃就吃、不想吃就不吃，你会觉得很无聊；即便吃到巧克力，也不会觉得多幸福。
                </p>
                <p>
                  但现在公司四五个人，只剩两块巧克力，我说咱们猜拳——那个过程你是很 suffer 的，你会想我怎么输了、或者我怎么赢了。这样，那块巧克力才变得更甜。
                </p>
              </div>
              <p className="pull">
                <span>suffering or struggle makes it sweeter</span>
              </p>

              <h3>别丢掉吃苦的能力</h3>
              <p>
                古人的思维，或者远古人类的思维是什么？能不奋斗就不奋斗，能不吃苦就不吃苦——因为要节能。
              </p>
              <p>
                但今天的人类社会已经不一样了，不需要再囤很多脂肪过冬。我们现在要的是获得幸福。而要获得幸福，你不能丢掉吃苦的能力——
                <strong>奋斗和吃苦本身，会让结果更甜。</strong>
              </p>
              <p>
                再举一个例子。竞争的过程中，你打败对手获得成功，会让你更快乐；如果只是一个人跟自己比，快乐其实少很多。
              </p>
              <p>
                所以简单来说：你要训练自己的吃苦能力，你会获得更大的满足感。这份满足感，就是从吃苦、从 suffer、从折磨里来的。
              </p>
              <p>
                他经常跟学生说：你们现在在哈佛商学院，如果你不感到恶心、不感到焦虑、不感到痛苦，你应该去看医生了。在哈佛商学院，你就应该感到痛苦、焦虑、恶心，就应该压力大。如果你连压力都没有，那说明脑子出问题了，必须去看心理医生。反过来，你感到有压力、感到痛苦，这很正常。
              </p>
              <p>
                在他看来，人生是什么？<strong>一场巨大的健身</strong>
                ——吃苦，获得成就；再吃苦，再获得成就。
              </p>
            </div>
          </section>

          <section className="chapter ch3" id="c3">
            <header className="ch-head reveal">
              <span className="num">03</span>
              <h2>
                意义感<em>meaning</em>
              </h2>
              <div>
                <span className="ch-sub">越聪明，越容易得不到</span>
              </div>
              <hr />
            </header>
            <div className="sheet reveal" style={delay(".12s")}>
              <p>第三个点最难。</p>
              <p>
                前两个点，跟你一说你就明白了。往往是认知水平越高，前两个点 get 得越快。但第三个点是反过来的：
                <strong>认知水平越高，你越得不到。</strong>
              </p>
              <p>它叫意义感。</p>
              <p>
                人生的意义到底是什么？这个得你自己去找。而往往是文化水平越高的人，陷入虚无、陷入意义感缺失的状况越多。这一点确实有点反常识。
              </p>
              <p>但他给出了解法。</p>

              <div className="solve">
                <h3>
                  <em>解法一</em>去爱，去服务
                </h3>
                <p>
                  如果你不知道人生的意义是什么，先做两件事：<strong>去爱，去服务。</strong>
                </p>
                <p>
                  在爱别人的过程中，你自然会体会到那种意义感。因为在爱别人、服务别人的过程中，你会有「被需要」的感觉，你会逐渐找到一点意义感。
                </p>
              </div>

              <div className="solve">
                <h3>
                  <em>解法二</em>回到传统价值
                </h3>
                <p>
                  第二个方法，我觉得非常厉害：如果你不知道人生的意义是什么，
                  <strong>一定要回归传统</strong>
                  。传统的意义是什么？你就别想那么多，先把传统的意义当作你人生的意义。
                </p>
                <p>
                  我们这一代确实有那种意义感的缺失。在他看来，这种缺失是从 2008 年开始的——从屏幕逐渐占据生活、从小屏幕和智能手机出现开始的。你的大脑接受不了这样一种硬件的转换，转不过弯，于是就失去了意义。
                </p>
                <p>
                  我观察到一个现象：现在大家好像都在假装松弛、假装慵懒，好像摆烂就很酷一样。这是典型的陷入虚无。
                </p>
                <p>
                  像「一个人活着要有志气」「你要胸怀大志」这种比较老派的词，我现在很少听到了。你今天说这种话，人家会笑你：你怎么还得失心这么重？着相了。网上传的这类话，搞得我都反应不过来。
                </p>
                <p>
                  但我觉得，如果你要假装很酷，你就很容易得到虚无。你不如直接说：我就是个俗人，我就是想通过自己的努力获得一定的成绩，我就是要出人头地。这很老派——你看你很久没听过了吧，我都想了一下才反应过来。
                </p>
                <p>为什么传统值得回去？</p>
                <p>
                  从尼采说「上帝已死」以后，关于人生意义的学说层出不穷。但只有传统价值观——你别管它有多少糟粕——它最核心的那个东西，是经过了时间考验的。
                </p>
                <p>
                  比如存在主义的鼻祖萨特，和女权主义的鼻祖波伏娃——他俩发明了什么？开放式性关系。行得通吗？行不通。因为它没有经过人类社会长时间的筛选和考验。
                </p>
                <p>
                  所以传统价值观本质上是什么？是人类社会经过长时间打磨之后，形成的一套体系——
                  <strong>它可以支撑一个人战胜虚无。</strong>
                </p>
                <p>
                  你仔细去想：国外的 Gentlemen 和国内的君子，本质上是一个东西，特别像。虽然带着点男权社会的毛病，这是有的，但它的道德标准、它的价值观，是可以支撑你战胜虚无的。
                </p>
              </div>

              <div className="solve">
                <h3>
                  <em>解法三</em>给自己一些责任
                </h3>
                <p>
                  获得意义感的第三个点：<strong>你要给自己一些责任。</strong>
                </p>
                <p>
                  在背负这个责任的时候，你要把痛苦当成其中的一环。别把痛苦看成一个纯负面的事，把它看得积极一点。
                </p>
                <p>在他看来，每天醒来你要告诉自己：我就是要背负属于我的十字架。</p>
                <p>
                  为什么？你总想着逃避痛苦，这本身不是坏事，但你迟早会失去承受痛苦的能力——这才是坏事。而那些大的价值、大的成绩，往往需要你通过吃苦得来。
                </p>
              </div>

              <h3>自我衡量：那场高中篮球赛</h3>
              <p>它也是你的一个自我衡量。</p>
              <p>
                高中篮球赛的冠军重要吗？对我们来说很不重要，这算个屁。但对那个真的训练了六年、从初中就开始练、最后拿到高中篮球赛冠军的人，意义重大——那就是他的青春。
              </p>
              <p>这就是吃苦给你带来的好处，是自我 suffer 带来的好处。</p>
              <p>
                包括我们看日本的那种田径、那种长跑，看的人热血沸腾。为什么？因为这对他们来说非常非常重要。
              </p>
              <p>
                之前分享过一句话，日本有位围棋高手说：我这局棋，输或赢，对这个世界来说完全毫无影响；
                <strong>但对我来说，就是我的宇宙。</strong>
              </p>
              <p>你要活在自己的天地里，给自己一点意义感。</p>
            </div>
          </section>

          <section className="finale">
            <div className="hp-ring reveal">
              <svg viewBox="0 0 240 240" aria-hidden="true">
                <circle
                  className="seg s1"
                  cx="120"
                  cy="120"
                  r="97"
                  transform="rotate(-90 120 120)"
                  style={delay(".1s")}
                />
                <circle
                  className="seg s2"
                  cx="120"
                  cy="120"
                  r="97"
                  transform="rotate(30 120 120)"
                  style={delay(".5s")}
                />
                <circle
                  className="seg s3"
                  cx="120"
                  cy="120"
                  r="97"
                  transform="rotate(150 120 120)"
                  style={delay(".9s")}
                />
              </svg>
              <b>幸福</b>
              <small>三者同时满足</small>
            </div>
            <p className="reveal" style={delay(".2s")}>
              希望大家都获得幸福，或者起码在朝着这个方向努力。
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}
