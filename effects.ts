/*
 * Page effects: animated code editor, scroll reveal, experience timeline,
 * card spotlight and the custom cursor. All of them stand down for reduced-motion visitors
 * and none of them is needed to read the page.
 */

const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- scroll reveal (About and anything marked) ---------- */
export function setupReveal(): void {
    document.documentElement.classList.add('js');
    const items = document.querySelectorAll<HTMLElement>('.reveal, [data-reveal]');
    if (!('IntersectionObserver' in window) || reducedMotion()) {
        items.forEach((el) => el.classList.add('in'));
        return;
    }
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in');
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
    );
    items.forEach((el) => {
        // Small stagger for siblings inside the same group.
        const group = el.closest('.reveal-group');
        if (group) el.style.transitionDelay = `${Array.from(group.querySelectorAll('[data-reveal]')).indexOf(el) * 90}ms`;
        observer.observe(el);
    });
}

/* ---------- experience timeline: the line fills as you scroll ---------- */
export function setupTimeline(): void {
    const timeline = document.querySelector<HTMLElement>('[data-timeline]');
    if (!timeline) return;
    const update = (): void => {
        const rect = timeline.getBoundingClientRect();
        const progress = (window.innerHeight * 0.6 - rect.top) / rect.height;
        timeline.style.setProperty('--tl', String(Math.max(0, Math.min(1, progress))));
    };
    if (reducedMotion()) {
        timeline.style.setProperty('--tl', '1');
        return;
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
}

/* ---------- spotlight: cards and page glow follow the pointer ---------- */
export function setupSpotlight(): void {
    if (!window.matchMedia('(hover: hover)').matches) return;
    document.querySelectorAll<HTMLElement>('.pillar, .work-card, .note-card').forEach((card) => {
        card.addEventListener('pointermove', (e: PointerEvent) => {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${e.clientX - r.left}px`);
            card.style.setProperty('--my', `${e.clientY - r.top}px`);
        });
    });
    if (reducedMotion()) return;
    const glow = document.createElement('div');
    glow.className = 'page-spot';
    glow.setAttribute('aria-hidden', 'true');
    document.body.prepend(glow);
    window.addEventListener('pointermove', (e: PointerEvent) => {
        glow.style.setProperty('--px', `${e.clientX}px`);
        glow.style.setProperty('--py', `${e.clientY}px`);
    });
}

/* ---------- custom cursor: a dot and a trailing ring ---------- */
export function setupCursor(): void {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || reducedMotion()) return;
    const dot = document.createElement('div');
    const ring = document.createElement('div');
    dot.className = 'cursor-dot';
    ring.className = 'cursor-ring';
    dot.setAttribute('aria-hidden', 'true');
    ring.setAttribute('aria-hidden', 'true');
    document.body.append(dot, ring);

    let x = 0, y = 0, rx = 0, ry = 0;
    window.addEventListener('pointermove', (e: PointerEvent) => {
        x = e.clientX;
        y = e.clientY;
        document.documentElement.classList.add('cursor-on');
        const target = e.target instanceof Element ? e.target : null;
        document.documentElement.classList.toggle('cursor-hot', !!target?.closest('a, button, summary, [data-contact]'));
    });
    document.addEventListener('pointerleave', () => document.documentElement.classList.remove('cursor-on'));
    const loop = (): void => {
        rx += (x - rx) * 0.16;
        ry += (y - ry) * 0.16;
        dot.style.transform = `translate(${x}px, ${y}px)`;
        ring.style.transform = `translate(${rx}px, ${ry}px)`;
        requestAnimationFrame(loop);
    };
    loop();
}

/* ---------- animated code editor ---------- */
const SNIPPET = [
    ['c', '// Turn a day of call-outs into a clear plan'],
    ['k', 'type', ' Shift = { site: ', 'k', 'string', '; guard: ', 'k', 'string', '; hours: ', 'k', 'number', ' };'],
    ['', ''],
    ['k', 'function', ' ', 'f', 'coverage', '(shifts: Shift[]) {'],
    ['', '  ', 'k', 'const', ' bySite = ', 'k', 'new', ' ', 'f', 'Map', '<', 'k', 'string', ', ', 'k', 'number', '>();'],
    ['', '  ', 'k', 'for', ' (', 'k', 'const', ' s ', 'k', 'of', ' shifts) {'],
    ['', '    bySite.', 'f', 'set', '(s.site, (bySite.', 'f', 'get', '(s.site) ?? ', 'n', '0', ') + s.hours);'],
    ['', '  }'],
    ['', '  ', 'k', 'return', ' [...bySite];'],
    ['', '}'],
] as const;

type Token = { cls: string; text: string };

function tokenise(): Token[][] {
    const lines: Token[][] = [];
    for (const row of SNIPPET) {
        const parts = row as readonly string[];
        const tokens: Token[] = [];
        let i = 0;
        // A row is a list of [class?, text] pairs: a known class code is followed by its text.
        const codes = ['c', 'k', 'f', 'n', 's'];
        if (parts.length === 2 && parts[0] === '') {
            if (parts[1]) tokens.push({ cls: '', text: parts[1] });
        } else {
            while (i < parts.length) {
                if (codes.includes(parts[i]) && i + 1 < parts.length) {
                    tokens.push({ cls: parts[i], text: parts[i + 1] });
                    i += 2;
                } else {
                    tokens.push({ cls: '', text: parts[i] });
                    i += 1;
                }
            }
        }
        lines.push(tokens);
    }
    return lines;
}

export function setupEditor(): void {
    const root = document.querySelector<HTMLElement>('[data-editor]');
    const code = root?.querySelector<HTMLElement>('[data-code]');
    const out = root?.querySelector<HTMLElement>('[data-out]');
    const state = root?.querySelector<HTMLElement>('[data-state]');
    if (!root || !code || !out || !state) return;

    const lines = tokenise();
    const results = ['coverage([...]) ran in 3 ms', '  Site A  ->  36 h', '  Site B  ->  24 h', '  Site C  ->  16 h', 'Done. 0 gaps found.'];

    const setState = (label: string, on: string): void => {
        state.textContent = label;
        state.dataset.on = on;
    };
    const render = (upTo: number): void => {
        // upTo = number of characters typed so far across all lines
        let left = upTo;
        code.textContent = '';
        lines.forEach((line, li) => {
            line.forEach((tok) => {
                if (left <= 0) return;
                const part = tok.text.slice(0, left);
                left -= part.length;
                const span = document.createElement('span');
                if (tok.cls) span.className = `tk-${tok.cls}`;
                span.textContent = part;
                code.append(span);
            });
            if (li < lines.length - 1 && left > 0) {
                code.append('\n');
                left -= 1;
            }
        });
    };
    const total = lines.reduce((n, l) => n + l.reduce((m, t) => m + t.text.length, 0) + 1, 0);
    const showOutput = (animated: boolean): void => {
        out.querySelectorAll('.out-line').forEach((n) => n.remove());
        results.forEach((text, i) => {
            const line = document.createElement('span');
            line.className = 'out-line';
            line.textContent = text;
            line.style.animationDelay = animated ? `${i * 350}ms` : '0ms';
            if (!animated) line.style.opacity = '1';
            out.append(line);
        });
    };

    if (reducedMotion()) {
        render(total);
        showOutput(false);
        setState('done', 'done');
        root.querySelector('.caret')?.remove();
        return;
    }

    let running = false;
    const play = (): void => {
        if (running) return;
        running = true;
        let n = 0;
        out.querySelectorAll('.out-line').forEach((x) => x.remove());
        setState('typing', 'typing');
        const type = (): void => {
            n += 2;
            render(n);
            if (n < total) {
                window.setTimeout(type, 28);
                return;
            }
            setState('running', 'running');
            window.setTimeout(() => {
                showOutput(true);
                window.setTimeout(() => {
                    setState('done', 'done');
                    window.setTimeout(() => {
                        running = false;
                        if (document.body.contains(root)) play();
                    }, 6000);
                }, results.length * 350);
            }, 700);
        };
        type();
    };

    new IntersectionObserver((entries, obs) => {
        if (entries.some((e) => e.isIntersecting)) {
            play();
            obs.disconnect();
        }
    }, { threshold: 0.4 }).observe(root);
}

/* ---------- light touches of motion: scroll bar, headings, magnetic buttons ---------- */
export function setupMotion(): void {
    if (reducedMotion()) return;

    // Thin progress bar at the top that fills as you scroll.
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.prepend(bar);
    const update = (): void => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`;
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();

    // Section headings glide in with a short accent line.
    if ('IntersectionObserver' in window) {
        const titles = document.querySelectorAll<HTMLElement>('.section-title');
        const seen = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('title-in');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.6 });
        titles.forEach((t) => { t.classList.add('title-line'); seen.observe(t); });
    }

    // Buttons lean a few pixels toward the pointer.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        document.querySelectorAll<HTMLElement>('.btn').forEach((btn) => {
            btn.addEventListener('pointermove', (e: PointerEvent) => {
                const r = btn.getBoundingClientRect();
                const x = ((e.clientX - r.left) / r.width - 0.5) * 8;
                const y = ((e.clientY - r.top) / r.height - 0.5) * 6;
                btn.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
            });
            btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
        });
    }
}
